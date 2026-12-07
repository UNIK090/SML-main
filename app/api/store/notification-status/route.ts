import { NextResponse } from 'next/server'
import { getOrderWhatsAppStatus } from '@/lib/order-whatsapp'
import { getOrderEmailStatus } from '@/lib/order-email'

export const dynamic = 'force-dynamic'

export async function GET() {
  const status = getOrderWhatsAppStatus()
  const emailStatus = getOrderEmailStatus()
  return NextResponse.json(
    {
      customerWhatsAppAvailable: status.customerConfigured,
      customerEmailAvailable: emailStatus.customerConfigured,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
