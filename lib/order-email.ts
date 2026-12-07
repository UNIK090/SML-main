export type OrderEmailStatus = {
  provider: 'Resend'
  configured: boolean
  customerConfigured: boolean
  adminConfigured: boolean
  detail: string
  setup: string[]
}

type OrderForEmail = {
  orderNumber: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  fulfilment: string
  deliveryProvider: 'RAPIDO' | 'UBER' | 'OLA' | null
  paymentMethod: 'UPI' | 'ON_CONFIRMATION'
  totalAmount: string
  pincode: string | null
  emailUpdates: boolean
  lines: { itemName: string; quantity: number }[]
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validSender(): boolean {
  const sender = process.env.EMAIL_FROM?.trim()
  if (!sender) return false
  const address = sender.match(/<([^>]+)>/)?.[1] ?? sender
  return EMAIL_PATTERN.test(address)
}

function providerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && validSender())
}

/** Returns safe setup information for the authenticated admin profile. */
export function getOrderEmailStatus(): OrderEmailStatus {
  const providerReady = providerConfigured()
  const adminConfigured = providerReady && EMAIL_PATTERN.test(process.env.ADMIN_EMAIL?.trim() ?? '')
  const setup = [
    ...(!process.env.RESEND_API_KEY?.trim() ? ['RESEND_API_KEY'] : []),
    ...(!validSender() ? ['EMAIL_FROM'] : []),
    ...(!adminConfigured ? ['ADMIN_EMAIL'] : []),
  ]

  return {
    provider: 'Resend',
    configured: providerReady && adminConfigured,
    customerConfigured: providerReady,
    adminConfigured,
    detail: providerReady && adminConfigured
      ? 'Order emails are ready. Admin alerts send automatically; customers are emailed only after opting in at checkout.'
      : 'Connect Resend and configure the admin email address. Customer email updates also require checkout opt-in.',
    setup,
  }
}

function formatAmount(value: string): string {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

async function sendOrderEmail(
  recipient: string,
  subject: string,
  text: string,
  role: 'admin' | 'customer',
  orderNumber: string,
) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  if (!apiKey || !from || !validSender() || !EMAIL_PATTERN.test(recipient)) {
    console.error(`[order-email] ${role} email not sent for ${orderNumber}: Resend or recipient email is not configured.`)
    return
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [recipient], subject, text }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300)
      throw new Error(`Resend returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`)
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Email provider request failed.'
    console.error(`[order-email] ${role} email failed for ${orderNumber}: ${detail}`)
  }
}

/** Sends the new-order emails after the order response has been returned. */
export async function notifyOnlineOrderEmail(order: OrderForEmail, trackingUrl: string | null) {
  const itemSummary = order.lines
    .slice(0, 5)
    .map((line) => `${line.itemName.slice(0, 55)} × ${line.quantity}`)
    .join(', ')
  const moreItems = order.lines.length > 5 ? `, +${order.lines.length - 5} more` : ''
  const items = `${itemSummary}${moreItems}`
  const fulfilment = order.fulfilment === 'DELIVERY'
    ? `Hyderabad delivery via ${order.deliveryProvider ?? 'ride partner'}${order.pincode ? ` · PIN ${order.pincode}` : ''} · customer pays ride fare to partner`
    : 'Store pickup'
  const tracking = trackingUrl ? `\nTrack your order: ${trackingUrl}` : ''
  const adminEmail = process.env.ADMIN_EMAIL?.trim() ?? ''

  const tasks: Promise<void>[] = []
  if (EMAIL_PATTERN.test(adminEmail)) {
    tasks.push(sendOrderEmail(
      adminEmail,
      `New online order ${order.orderNumber}`,
      [
        `A new online order was placed: ${order.orderNumber}`,
        `Customer: ${order.customerName} · ${order.customerPhone}`,
        `Items: ${items}`,
        `Total: ${formatAmount(order.totalAmount)}`,
        fulfilment,
      ].join('\n'),
      'admin',
      order.orderNumber,
    ))
  } else {
    console.error(`[order-email] Admin email not sent for ${order.orderNumber}: configure ADMIN_EMAIL with a valid address.`)
  }

  if (order.emailUpdates && order.customerEmail) {
    tasks.push(sendOrderEmail(
      order.customerEmail,
      `We received order ${order.orderNumber}`,
      [
        `Hello ${order.customerName},`,
        '',
        `We received your order ${order.orderNumber}.`,
        `Items: ${items}`,
        `Total: ${formatAmount(order.totalAmount)}`,
        'The shop will contact you to confirm availability and arrangements.',
        ...(order.paymentMethod === 'UPI' ? ['UPI payment is pending shop verification.'] : []),
        ...(order.fulfilment === 'DELIVERY' ? [`Delivery is aimed within 24 hours after confirmation, subject to availability. Ride fare is paid directly to ${order.deliveryProvider ?? 'the partner'}.`] : []),
        tracking,
      ].filter(Boolean).join('\n'),
      'customer',
      order.orderNumber,
    ))
  }

  await Promise.all(tasks)
}
