'use client'

import { AtSign, CirclePlay, ExternalLink } from 'lucide-react'
import { useApi } from '@/lib/use-api'

type SocialPost = {
  id: string
  platform: 'youtube' | 'instagram'
  kind: 'video' | 'reel'
  title: string
  thumbnailUrl: string | null
  embedUrl: string
  watchUrl: string
  publishedAt: string | null
}

type FeedPayload = {
  posts: SocialPost[]
  youtubeUrl: string | null
  instagramUrl: string | null
}

function publishedLabel(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function mutedAutoplayUrl(post: SocialPost): string {
  const url = new URL(post.embedUrl)
  url.searchParams.set('autoplay', '1')
  url.searchParams.set('mute', '1')
  if (post.platform === 'youtube') {
    url.searchParams.set('controls', '0')
    url.searchParams.set('playsinline', '1')
    url.searchParams.set('loop', '1')
    url.searchParams.set('playlist', url.pathname.split('/').filter(Boolean).at(-1) ?? '')
    url.searchParams.set('rel', '0')
  }
  return url.toString()
}

export default function SocialFeedSection() {
  const feed = useApi<FeedPayload>('/api/store/social-feed', { refreshInterval: 60_000 })
  const posts = feed.data?.posts ?? []

  return (
    <section className="sf-social-gallery px-4 py-14 sm:px-7" aria-labelledby="social-feed-title">
      <div className="mx-auto w-full max-w-[68rem]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="sf-eyebrow"><CirclePlay className="size-3.5" /> From our channels</p>
            <h2 id="social-feed-title" className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Videos &amp; Reels</h2>
            <p className="mt-2 max-w-xl text-sm leading-6" style={{ color: 'var(--sf-muted)' }}>
              Browse our latest jewellery videos and Reels. Clips play muted.
            </p>
          </div>
          {feed.data && (
            <div className="flex flex-wrap gap-2">
              {feed.data.youtubeUrl && (
                <a href={feed.data.youtubeUrl} target="_blank" rel="noreferrer" className="sf-btn sf-btn-ghost h-9 px-3 text-xs">
                  <CirclePlay className="size-3.5" /> YouTube channel
                </a>
              )}
              {feed.data.instagramUrl && (
                <a href={feed.data.instagramUrl} target="_blank" rel="noreferrer" className="sf-btn sf-btn-ghost h-9 px-3 text-xs">
                  <AtSign className="size-3.5" /> Instagram
                </a>
              )}
            </div>
          )}
        </header>

        {feed.isLoading && (
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 3 }, (_, index) => <div key={index} className="aspect-video w-72 shrink-0 animate-pulse rounded-2xl bg-cream" />)}
          </div>
        )}

        {feed.error && (
          <p role="status" className="rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted-foreground">
            The latest videos are temporarily unavailable. Please try again later.
          </p>
        )}

        {!feed.isLoading && !feed.error && feed.data && posts.length > 0 && (
          <ul
            className="sf-social-rail -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-4 sm:-mx-7 sm:px-7"
            aria-label="Videos and Reels, scroll horizontally"
            tabIndex={0}
          >
            {posts.map((post) => (
              <li key={post.id} className="w-[min(76vw,22rem)] shrink-0 snap-start sm:w-[20rem]">
                <article className="sf-card h-full overflow-hidden">
                  <div className={`relative overflow-hidden bg-black ${post.kind === 'reel' ? 'aspect-[9/16]' : 'aspect-video'}`}>
                    {post.thumbnailUrl && (
                      <img src={post.thumbnailUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                    )}
                    <iframe
                      src={mutedAutoplayUrl(post)}
                      title={`${post.title} — muted autoplay`}
                      loading="lazy"
                      allow="autoplay; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="absolute inset-0 size-full border-0"
                    />
                    <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-white">
                      {post.platform === 'youtube' ? 'YouTube · muted' : post.kind === 'reel' ? 'Instagram Reel' : 'Instagram video'}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-semibold leading-5">{post.title}</h3>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-[11px] text-muted-foreground">{publishedLabel(post.publishedAt)}</span>
                      <a href={post.watchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-gold-deep hover:underline">
                        Watch <ExternalLink className="size-3" />
                      </a>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}

        {!feed.isLoading && !feed.error && feed.data && posts.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-muted-foreground">
            Videos and Reels will appear here.
          </p>
        )}

      </div>
    </section>
  )
}
