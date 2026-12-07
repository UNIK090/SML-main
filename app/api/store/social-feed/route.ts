import { NextResponse } from 'next/server'
import { asc, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { storeSocialPosts } from '@/lib/db/schema'
import { isConnectionError } from '@/lib/db/errors'
import { getShopDetails } from '@/lib/shop'
import { parseSocialPostUrl } from '@/lib/social-posts'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [rows, shop] = await Promise.all([
      db.select().from(storeSocialPosts)
        .where(eq(storeSocialPosts.active, true))
        .orderBy(asc(storeSocialPosts.displayOrder), desc(storeSocialPosts.createdAt))
        .limit(18),
      getShopDetails(),
    ])

    const posts = rows.map((row) => {
      const parsed = parseSocialPostUrl(row.url)
      if (!parsed) throw new Error(`Social post ${row.id} has an invalid saved URL.`)
      return {
        id: String(row.id),
        platform: parsed.platform === 'YOUTUBE' ? 'youtube' as const : 'instagram' as const,
        kind: parsed.kind,
        title: row.title?.trim() || (parsed.kind === 'reel' ? 'Instagram Reel' : parsed.platform === 'YOUTUBE' ? 'YouTube video' : 'Instagram video'),
        thumbnailUrl: parsed.thumbnailUrl,
        embedUrl: parsed.embedUrl,
        watchUrl: parsed.watchUrl,
        publishedAt: row.createdAt.toISOString(),
      }
    })

    return NextResponse.json({
      posts,
      youtubeUrl: shop.youtubeUrl,
      instagramUrl: shop.instagramUrl,
    }, {
      headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' },
    })
  } catch (error) {
    console.error('[store/social-feed] Failed to load saved media:', error)
    if (isConnectionError(error)) return NextResponse.json({ error: 'The media gallery is temporarily unavailable.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not load videos and Reels.' }, { status: 500 })
  }
}
