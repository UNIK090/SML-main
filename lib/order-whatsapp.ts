import { normalisePhone, sendWhatsAppTemplate, type SendResult } from '@/lib/messaging'

export type OrderWhatsAppStatus = {
  provider: 'Meta WhatsApp Cloud API'
  configured: boolean
  customerConfigured: boolean
  adminConfigured: boolean
  detail: string
  setup: string[]
}

type OrderForNotification = {
  orderNumber: string
  publicToken: string
  customerName: string
  customerPhone: string
  fulfilment: string
  deliveryProvider: 'RAPIDO' | 'UBER' | 'OLA' | null
  paymentMethod: 'UPI' | 'ON_CONFIRMATION'
  totalAmount: string
  itemCount: number
  pincode: string | null
  whatsappUpdates: boolean
  emailUpdates: boolean
  customerEmail: string | null
  lines: { itemName: string; quantity: number }[]
}

const ORDER_TEMPLATE = () => process.env.ORDER_WHATSAPP_TEMPLATE_NAME?.trim()
const ADMIN_NUMBER = () => normalisePhone(process.env.ORDER_ADMIN_WHATSAPP ?? '')

function hasMetaCredentials(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_GRAPH_API_VERSION &&
    /^v\d+\.\d+$/.test(process.env.WHATSAPP_GRAPH_API_VERSION.trim()) &&
    ORDER_TEMPLATE(),
  )
}

/** Returns safe setup information for the authenticated admin profile. */
export function getOrderWhatsAppStatus(): OrderWhatsAppStatus {
  const customerConfigured = hasMetaCredentials()
  const adminConfigured = Boolean(ADMIN_NUMBER())
  const configured = customerConfigured && adminConfigured
  const setup = [
    ...(!process.env.WHATSAPP_ACCESS_TOKEN ? ['WHATSAPP_ACCESS_TOKEN'] : []),
    ...(!process.env.WHATSAPP_PHONE_NUMBER_ID ? ['WHATSAPP_PHONE_NUMBER_ID'] : []),
    ...(!process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || !/^v\d+\.\d+$/.test(process.env.WHATSAPP_GRAPH_API_VERSION.trim())
      ? ['WHATSAPP_GRAPH_API_VERSION']
      : []),
    ...(!ORDER_TEMPLATE() ? ['ORDER_WHATSAPP_TEMPLATE_NAME'] : []),
    ...(!adminConfigured ? ['ORDER_ADMIN_WHATSAPP'] : []),
  ]

  return {
    provider: 'Meta WhatsApp Cloud API',
    configured,
    customerConfigured,
    adminConfigured,
    detail: configured
      ? 'Order alerts are ready. Admin alerts send automatically; customers are messaged only after opting in at checkout.'
      : 'Connect an approved WhatsApp Business sender and order template. Customer alerts also require checkout opt-in.',
    setup,
  }
}

function formatAmount(value: string): string {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

function truncateTemplateText(message: string): string {
  return message.length <= 1_024 ? message : `${message.slice(0, 980).trimEnd()}…`
}

async function send(phone: string, message: string, role: 'admin' | 'customer', orderNumber: string) {
  const templateName = ORDER_TEMPLATE()
  if (!templateName || !hasMetaCredentials()) {
    console.error(`[order-whatsapp] ${role} notification not sent for ${orderNumber}: WhatsApp template or credentials are not configured.`)
    return
  }

  const recipient = normalisePhone(phone)
  if (!recipient) {
    console.error(`[order-whatsapp] ${role} notification not sent for ${orderNumber}: recipient phone is invalid.`)
    return
  }

  const result: SendResult = await sendWhatsAppTemplate({
    phone: recipient,
    message: truncateTemplateText(message),
    templateName,
  })

  if (!result.delivered) {
    console.error(`[order-whatsapp] ${role} notification failed for ${orderNumber}: ${result.detail ?? result.status}`)
  }
}

/** Sends the new-order alert after the order response has been returned. */
export async function notifyOnlineOrder(order: OrderForNotification, trackingUrl: string | null) {
  const items = order.lines
    .slice(0, 5)
    .map((line) => `${line.itemName.slice(0, 55)} × ${line.quantity}`)
    .join(', ')
  const moreItems = order.lines.length > 5 ? `, +${order.lines.length - 5} more` : ''
  const itemSummary = `${items}${moreItems}`
  const fulfilment = order.fulfilment === 'DELIVERY'
    ? `Hyderabad delivery via ${order.deliveryProvider ?? 'ride partner'}${order.pincode ? ` · PIN ${order.pincode}` : ''} · customer pays ride fare to partner`
    : 'Store pickup'

  const adminPhone = ADMIN_NUMBER()
  const tasks: Promise<void>[] = []

  if (adminPhone) {
    tasks.push(send(
      adminPhone,
      `New online order · ${order.orderNumber}\nCustomer: ${order.customerName} · ${order.customerPhone}\nItems: ${itemSummary}\nTotal: ${formatAmount(order.totalAmount)}\n${fulfilment}`,
      'admin',
      order.orderNumber,
    ))
  } else {
    console.error(`[order-whatsapp] Admin notification not sent for ${order.orderNumber}: set ORDER_ADMIN_WHATSAPP to the admin's WhatsApp number.`)
  }

  if (order.whatsappUpdates) {
    const tracking = trackingUrl ? ` Track your order: ${trackingUrl}` : ''
    tasks.push(send(
      order.customerPhone,
      `Hello ${order.customerName}, we received your order ${order.orderNumber} for ${formatAmount(order.totalAmount)} (${itemSummary}). The shop will contact you to confirm availability and arrangements.${order.paymentMethod === 'UPI' ? ' UPI payment is pending shop verification.' : ''}${order.fulfilment === 'DELIVERY' ? ` Delivery is aimed within 24 hours after confirmation, subject to availability; ride fare is paid directly to ${order.deliveryProvider ?? 'the partner'}.` : ''}${tracking}`,
      'customer',
      order.orderNumber,
    ))
  }

  await Promise.all(tasks)
}
