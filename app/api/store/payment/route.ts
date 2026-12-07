import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { shopProfile } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'
import { PROFILE_ID, getShopDetails } from '@/lib/shop'

/** Public payment details needed to create an amount-specific UPI QR at checkout. */
export async function GET() {
  try {
    const [[profile], shop] = await Promise.all([
      db.select({
        upiVpa: shopProfile.upiVpa,
        paymentQrData: shopProfile.paymentQrData,
        paymentQrMimeType: shopProfile.paymentQrMimeType,
        updatedAt: shopProfile.updatedAt,
      }).from(shopProfile).where(eq(shopProfile.id, PROFILE_ID)),
      getShopDetails(),
    ])
    return NextResponse.json({
      upiVpa: profile?.upiVpa ?? null,
      payeeName: shop.name,
      qrAvailable: Boolean(profile?.paymentQrData && profile.paymentQrMimeType),
      qrUpdatedAt: profile?.updatedAt?.toISOString() ?? null,
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[store-payment] Could not load payment settings:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Online payment details are temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load online payment details.' }, { status: 500 })
  }
}
