import { NextResponse } from 'next/server'
import { and, desc, eq, gt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { inventoryItems, productReviews } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'

export async function GET(request: Request) {
  try {
    const code = Number(new URL(request.url).searchParams.get('code'))
    if (!Number.isInteger(code) || code <= 0) {
      return NextResponse.json({ error: 'That product code is not valid.' }, { status: 400 })
    }

    const [item] = await db.select({ id: inventoryItems.id })
      .from(inventoryItems)
      .where(and(eq(inventoryItems.code, code), eq(inventoryItems.published, true)))
    if (!item) return NextResponse.json({ error: 'This piece is not available for review.' }, { status: 404 })

    const [reviews, [summary]] = await Promise.all([
      db.select({
        id: productReviews.id,
        customerName: productReviews.customerName,
        rating: productReviews.rating,
        reviewText: productReviews.reviewText,
        createdAt: productReviews.createdAt,
      })
        .from(productReviews)
        .where(and(eq(productReviews.itemId, item.id), eq(productReviews.status, 'APPROVED')))
        .orderBy(desc(productReviews.createdAt))
        .limit(50),
      db.select({
        count: sql<number>`count(*)`,
        average: sql<number>`coalesce(avg(${productReviews.rating}), 0)`,
      })
        .from(productReviews)
        .where(and(eq(productReviews.itemId, item.id), eq(productReviews.status, 'APPROVED'))),
    ])

    return NextResponse.json({
      reviews: reviews.map((review) => ({ ...review, createdAt: review.createdAt.toISOString() })),
      reviewCount: Number(summary?.count ?? 0),
      averageRating: Number(summary?.average ?? 0),
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[store/reviews] Failed to load product reviews:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Reviews are temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load reviews.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return NextResponse.json({ error: 'Send a valid review to continue.' }, { status: 400 })
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return NextResponse.json({ error: 'Send a valid review to continue.' }, { status: 400 })
  }
  const body = raw as Record<string, unknown>

  try {
    const code = Number(body.code)
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : ''
    const reviewText = typeof body.reviewText === 'string' ? body.reviewText.trim() : ''
    const rating = Number(body.rating)

    if (!Number.isInteger(code) || code <= 0) return NextResponse.json({ error: 'That product code is not valid.' }, { status: 400 })
    if (customerName.length < 2 || customerName.length > 60) {
      return NextResponse.json({ error: 'Enter a name between 2 and 60 characters.' }, { status: 400 })
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Choose a rating from 1 to 5 stars.' }, { status: 400 })
    }
    if (reviewText.length < 10 || reviewText.length > 1000) {
      return NextResponse.json({ error: 'Write a review between 10 and 1,000 characters.' }, { status: 400 })
    }

    const [item] = await db.select({ id: inventoryItems.id })
      .from(inventoryItems)
      .where(and(eq(inventoryItems.code, code), eq(inventoryItems.published, true)))
    if (!item) return NextResponse.json({ error: 'This piece is not available for review.' }, { status: 404 })

    const normalizedName = customerName.toLocaleLowerCase('en-IN')
    const [duplicate] = await db.select({ id: productReviews.id })
      .from(productReviews)
      .where(and(
        eq(productReviews.itemId, item.id),
        sql`lower(${productReviews.customerName}) = ${normalizedName}`,
        eq(productReviews.reviewText, reviewText),
        gt(productReviews.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)),
      ))
      .limit(1)
    if (duplicate) return NextResponse.json({ error: 'That review was already submitted.' }, { status: 409 })

    await db.insert(productReviews).values({
      itemId: item.id,
      customerName,
      rating,
      reviewText,
      status: 'PENDING',
    })

    return NextResponse.json({ submitted: true, status: 'PENDING' }, { status: 201 })
  } catch (error) {
    console.error('[store/reviews] Failed to submit product review:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'Reviews are temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not submit the review.' }, { status: 500 })
  }
}
