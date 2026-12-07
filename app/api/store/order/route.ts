import { NextResponse } from 'next/server'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { storeOrderItems, storeOrders } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'
import { normalisePhone } from '@/lib/messaging'
import { getShopDetails } from '@/lib/shop'
import type { PublicOrder } from '@/lib/types'

const PRIVATE_ORDER_NUMBER = /^SML-[A-F0-9]{32}$/

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams
    const orderNumber = params.get('orderNumber')?.trim() ?? ''
    const token = params.get('t')?.trim() ?? ''
    if (!orderNumber || !token) return NextResponse.json({ error: 'This order link is incomplete.' }, { status: 400 })

    return await readPublicOrder(orderNumber, (order) => order.publicToken === token)
  } catch (error) {
    console.error('[v0] Failed to load public order:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'The shop is temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load that order.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { orderNumber?: unknown; phoneNumber?: unknown }
    const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim().toUpperCase() : ''
    const phoneNumber = typeof body.phoneNumber === 'string' ? normalisePhone(body.phoneNumber) : null
    if (!orderNumber || !phoneNumber) {
      return NextResponse.json({ error: 'Enter the order number and the mobile number used at checkout.' }, { status: 400 })
    }

    if (!PRIVATE_ORDER_NUMBER.test(orderNumber)) {
      return NextResponse.json({ error: 'We could not find that order. Check the details or contact the shop.' }, { status: 404 })
    }

    return await readPublicOrder(orderNumber, (order) => normalisePhone(order.customerPhone) === phoneNumber)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'The order details could not be read. Please try again.' }, { status: 400 })
    }
    console.error('[v0] Failed to verify public order:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'The shop is temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load that order.' }, { status: 500 })
  }
}

async function readPublicOrder(
  orderNumber: string,
  isAuthorised: (order: typeof storeOrders.$inferSelect) => boolean,
) {
  const [order] = await db.select().from(storeOrders).where(eq(storeOrders.orderNumber, orderNumber))
  if (!order || !isAuthorised(order)) {
    return NextResponse.json({ error: 'We could not find that order. Check the details or contact the shop.' }, { status: 404 })
  }

  const [lines, shop] = await Promise.all([
    db.select().from(storeOrderItems).where(eq(storeOrderItems.orderNumber, orderNumber)).orderBy(asc(storeOrderItems.id)),
    getShopDetails(),
  ])

  const body: PublicOrder = {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    status: order.status as PublicOrder['status'],
    paymentStatus: order.paymentStatus as PublicOrder['paymentStatus'],
    paymentMethod: order.paymentMethod as PublicOrder['paymentMethod'],
    fulfilment: order.fulfilment,
    deliveryProvider: order.deliveryProvider as PublicOrder['deliveryProvider'],
    deliveryTrackingUrl: order.deliveryTrackingUrl,
    totalAmount: order.totalAmount,
    itemCount: order.itemCount,
    createdAt: order.createdAt.toISOString(),
    shop: { name: shop.name, phone: shop.phone, address: shop.address },
    lines: lines.map((line) => ({
      id: line.id,
      itemCode: line.itemCode,
      itemName: line.itemName,
      category: line.category,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    })),
  }

  return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })
}
