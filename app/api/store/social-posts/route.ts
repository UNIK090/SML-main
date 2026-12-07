import { NextResponse } from 'next/server'
import { asc, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { storeSocialPosts } from '@/lib/db/schema'
import { isConnectionError, isUniqueViolation } from '@/lib/db/errors'
import { requireAdmin } from '@/lib/db/guard'
import { parseSocialPostUrl } from '@/lib/social-posts'

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    return body as Record<string, unknown>
  } catch {
    return null
  }
}

function parseTitle(value: unknown): { title: string | null; error: string | null } {
  if (value === undefined || value === null || value === '') return { title: null, error: null }
  if (typeof value !== 'string') return { title: null, error: 'Enter a valid title.' }
  const title = value.trim()
  if (title.length > 120) return { title: null, error: 'Titles must be 120 characters or fewer.' }
  return { title: title || null, error: null }
}

function parseOrder(value: unknown): number | null {
  if (value === undefined) return 0
  const order = Number(value)
  return Number.isInteger(order) && order >= 0 && order <= 9999 ? order : null
}

function databaseError(error: unknown) {
  console.error('[store/social-posts] Database operation failed:', error)
  if (isConnectionError(error)) {
    return NextResponse.json({ error: 'Could not reach the database. Please try again.' }, { status: 503 })
  }
  if (isUniqueViolation(error)) {
    return NextResponse.json({ error: 'That video or Reel is already in the gallery.' }, { status: 409 })
  }
  return NextResponse.json({ error: 'Could not update the media gallery.' }, { status: 500 })
}

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    const posts = await db.select().from(storeSocialPosts)
      .orderBy(asc(storeSocialPosts.displayOrder), desc(storeSocialPosts.createdAt))
    return NextResponse.json({ posts })
  } catch (error) {
    return databaseError(error)
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const body = await readBody(request)
  if (!body) return NextResponse.json({ error: 'Send a valid video or Reel link.' }, { status: 400 })

  const parsedUrl = parseSocialPostUrl(body.url)
  if (!parsedUrl) {
    return NextResponse.json({ error: 'Paste a valid HTTPS YouTube video or Instagram Reel URL.' }, { status: 400 })
  }
  const { title, error: titleError } = parseTitle(body.title)
  if (titleError) return NextResponse.json({ error: titleError }, { status: 400 })
  const displayOrder = parseOrder(body.displayOrder)
  if (displayOrder === null) return NextResponse.json({ error: 'Display order must be a whole number from 0 to 9,999.' }, { status: 400 })
  if (body.active !== undefined && typeof body.active !== 'boolean') {
    return NextResponse.json({ error: 'Choose whether this post should be visible.' }, { status: 400 })
  }

  try {
    const [post] = await db.insert(storeSocialPosts).values({
      platform: parsedUrl.platform,
      url: parsedUrl.url,
      title,
      displayOrder,
      active: body.active ?? true,
    }).returning()
    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    return databaseError(error)
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const body = await readBody(request)
  if (!body) return NextResponse.json({ error: 'Send a valid update.' }, { status: 400 })

  const id = Number(body.id)
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'Choose a valid video or Reel.' }, { status: 400 })

  const patch: Partial<typeof storeSocialPosts.$inferInsert> = { updatedAt: new Date() }
  if (body.url !== undefined) {
    const parsedUrl = parseSocialPostUrl(body.url)
    if (!parsedUrl) {
      return NextResponse.json({ error: 'Paste a valid HTTPS YouTube video or Instagram Reel URL.' }, { status: 400 })
    }
    patch.url = parsedUrl.url
    patch.platform = parsedUrl.platform
  }
  if (body.title !== undefined) {
    const { title, error } = parseTitle(body.title)
    if (error) return NextResponse.json({ error }, { status: 400 })
    patch.title = title
  }
  if (body.displayOrder !== undefined) {
    const displayOrder = parseOrder(body.displayOrder)
    if (displayOrder === null) return NextResponse.json({ error: 'Display order must be a whole number from 0 to 9,999.' }, { status: 400 })
    patch.displayOrder = displayOrder
  }
  if (body.active !== undefined) {
    if (typeof body.active !== 'boolean') return NextResponse.json({ error: 'Choose whether this post should be visible.' }, { status: 400 })
    patch.active = body.active
  }
  if (Object.keys(patch).length === 1) return NextResponse.json({ error: 'Choose a change to save.' }, { status: 400 })

  try {
    const [post] = await db.update(storeSocialPosts).set(patch)
      .where(eq(storeSocialPosts.id, id))
      .returning()
    if (!post) return NextResponse.json({ error: 'That video or Reel was not found.' }, { status: 404 })
    return NextResponse.json({ post })
  } catch (error) {
    return databaseError(error)
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'Choose a valid video or Reel.' }, { status: 400 })

  try {
    const [deleted] = await db.delete(storeSocialPosts)
      .where(eq(storeSocialPosts.id, id))
      .returning({ id: storeSocialPosts.id })
    if (!deleted) return NextResponse.json({ error: 'That video or Reel was not found.' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return databaseError(error)
  }
}
