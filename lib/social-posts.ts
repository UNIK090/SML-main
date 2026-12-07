export type SocialPlatform = 'YOUTUBE' | 'INSTAGRAM'

export type ParsedSocialPostUrl = {
  platform: SocialPlatform
  kind: 'video' | 'reel'
  url: string
  watchUrl: string
  embedUrl: string
  thumbnailUrl: string | null
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

export function parseSocialPostUrl(value: unknown): ParsedSocialPostUrl | null {
  if (typeof value !== 'string' || value.length > 500) return null
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null

  const hostname = url.hostname.toLowerCase()
  const isYouTube = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(hostname)
  if (isYouTube) {
    const videoId = hostname === 'youtu.be'
      ? url.pathname.split('/').filter(Boolean)[0]
      : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]
    if (!videoId || !YOUTUBE_ID.test(videoId)) return null
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`
    return {
      platform: 'YOUTUBE',
      kind: 'video',
      url: canonicalUrl,
      watchUrl: canonicalUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    }
  }

  if (hostname === 'instagram.com' || hostname === 'www.instagram.com') {
    const match = url.pathname.match(/^\/(reel|p|tv)\/([^/]+)/)
    if (!match) return null
    const [, contentType, shortcode] = match
    const canonicalUrl = `https://www.instagram.com/${contentType}/${encodeURIComponent(shortcode)}/`
    return {
      platform: 'INSTAGRAM',
      kind: contentType === 'reel' ? 'reel' : 'video',
      url: canonicalUrl,
      watchUrl: canonicalUrl,
      embedUrl: `https://www.instagram.com/${contentType}/${encodeURIComponent(shortcode)}/embed/`,
      thumbnailUrl: null,
    }
  }

  return null
}
