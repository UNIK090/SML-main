import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { shopProfile } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'
import { requireAdmin } from '@/lib/db/guard'
import { PROFILE_ID } from '@/lib/shop'

const MAX_BYTES = 400 * 1024

function imageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  return null
}

/** The uploaded store QR can be viewed publicly and uploaded only by an admin. */
export async function GET() {
  try {
    const [profile] = await db.select({
      data: shopProfile.paymentQrData,
      mime: shopProfile.paymentQrMimeType,
    }).from(shopProfile).where(eq(shopProfile.id, PROFILE_ID))
    if (!profile?.data || !profile.mime) return new NextResponse(null, { status: 404 })
    const bytes = Buffer.from(profile.data, 'base64')
    return new NextResponse(new Uint8Array(bytes), {
      headers: { 'Content-Type': profile.mime, 'Content-Length': String(bytes.length), 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('[store-payment] Could not load payment QR:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Could not reach the database.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load the payment QR.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    if (!request.headers.get('content-type')?.includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Upload an image file.' }, { status: 400 })
    }
    const file = (await request.formData()).get('image')
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'Choose a non-empty QR image.' }, { status: 400 })
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Use a payment QR image under 400 KB.' }, { status: 413 })
    const bytes = new Uint8Array(await file.arrayBuffer())
    const mime = imageMime(bytes)
    if (!mime) return NextResponse.json({ error: 'Use a PNG, JPEG, or WebP QR image.' }, { status: 415 })

    await db.insert(shopProfile).values({
      id: PROFILE_ID,
      name: process.env.SHOP_NAME?.trim() || 'SRI MAHA LAXMI JEWELLERS',
      paymentQrData: Buffer.from(bytes).toString('base64'),
      paymentQrMimeType: mime,
      paymentQrByteSize: bytes.length,
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: shopProfile.id,
      set: {
        paymentQrData: Buffer.from(bytes).toString('base64'),
        paymentQrMimeType: mime,
        paymentQrByteSize: bytes.length,
        updatedAt: new Date(),
      },
    })
    return NextResponse.json({ success: true, qrUpdatedAt: new Date().toISOString() })
  } catch (error) {
    console.error('[store-payment] Could not save payment QR:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Could not reach the database.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not save the payment QR.' }, { status: 500 })
  }
}

export async function DELETE() {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    await db.update(shopProfile).set({
      paymentQrData: null,
      paymentQrMimeType: null,
      paymentQrByteSize: null,
      updatedAt: new Date(),
    }).where(eq(shopProfile.id, PROFILE_ID))
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[store-payment] Could not remove payment QR:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Could not reach the database.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not remove the payment QR.' }, { status: 500 })
  }
}
