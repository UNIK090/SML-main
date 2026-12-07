import { NextResponse } from 'next/server'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { inventoryItems, productReviews } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'
import { requireAdmin } from '@/lib/db/guard'

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    const reviews = await db.select({
      id: productReviews.id,
      itemId: productReviews.itemId,
      itemCode: inventoryItems.code,
      itemName: inventoryItems.name,
      customerName: productReviews.customerName,
      rating: productReviews.rating,
      reviewText: productReviews.reviewText,
      createdAt: productReviews.createdAt,
    })
      .from(productReviews)
      .innerJoin(inventoryItems, eq(inventoryItems.id, productReviews.itemId))
      .where(eq(productReviews.status, 'PENDING'))
      .orderBy(desc(productReviews.createdAt))
      .limit(100)

    return NextResponse.json({ reviews: reviews.map((review) => ({ ...review, createdAt: review.createdAt.toISOString() })) })
  } catch (error) {
    console.error('[reviews] Failed to load moderation queue:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Could not reach the database. Please try again.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load product reviews.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    const raw: unknown = await request.json()
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return NextResponse.json({ error: 'Choose a review and an action.' }, { status: 400 })
    }

    const body = raw as Record<string, unknown>
    const id = Number(body.id)
    const status = body.status
    if (!Number.isInteger(id) || id < 1 || (status !== 'APPROVED' && status !== 'REJECTED')) {
      return NextResponse.json({ error: 'Choose a valid review and action.' }, { status: 400 })
    }

    const [review] = await db.update(productReviews)
      .set({ status, approvedAt: status === 'APPROVED' ? new Date() : null })
      .where(and(eq(productReviews.id, id), eq(productReviews.status, 'PENDING')))
      .returning({ id: productReviews.id })
    if (!review) return NextResponse.json({ error: 'That review is no longer awaiting moderation.' }, { status: 404 })

    return NextResponse.json({ id: review.id, status })
  } catch (error) {
    console.error('[reviews] Failed to moderate product review:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Could not reach the database. Please try again.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not update the review.' }, { status: 500 })
  }
}
