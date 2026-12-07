'use client'

import { useState, type FormEvent } from 'react'
import { AtSign, Check, CirclePlay, Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, EmptyState, Field, Input, Notice, SectionHeading, WorkspaceHero } from '@/components/ui'
import { useApi } from '@/lib/use-api'

type MediaPost = {
  id: number
  platform: 'YOUTUBE' | 'INSTAGRAM'
  url: string
  title: string | null
  active: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string
}

type MediaPayload = { posts: MediaPost[] }
type Draft = { url: string; title: string; displayOrder: string }
const EMPTY_DRAFT: Draft = { url: '', title: '', displayOrder: '0' }

export default function MediaSection() {
  const data = useApi<MediaPayload>('/api/store/social-posts', { refreshInterval: 60_000 })
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState<Draft>(EMPTY_DRAFT)
  const [busy, setBusy] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const posts = data.data?.posts ?? []

  const send = async (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: Record<string, unknown>) => {
    const response = await fetch(url, {
      method,
      headers: method === 'DELETE' ? undefined : { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await response.text()
    const result = text ? JSON.parse(text) as { error?: string } : {}
    if (!response.ok) throw new Error(result.error ?? 'Could not save this media item.')
  }

  const addPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await send('/api/store/social-posts', 'POST', {
        url: draft.url,
        title: draft.title,
        displayOrder: Number(draft.displayOrder),
      })
      setDraft(EMPTY_DRAFT)
      setMessage('Video or Reel added to the gallery.')
      void data.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add that link.')
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (post: MediaPost) => {
    setEditingId(post.id)
    setEditDraft({ url: post.url, title: post.title ?? '', displayOrder: String(post.displayOrder) })
    setError('')
    setMessage('')
  }

  const saveEdit = async (post: MediaPost) => {
    setBusyId(post.id)
    setError('')
    setMessage('')
    try {
      await send('/api/store/social-posts', 'PATCH', {
        id: post.id,
        url: editDraft.url,
        title: editDraft.title,
        displayOrder: Number(editDraft.displayOrder),
      })
      setEditingId(null)
      setMessage('Gallery item updated.')
      void data.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update that item.')
    } finally {
      setBusyId(null)
    }
  }

  const togglePost = async (post: MediaPost) => {
    setBusyId(post.id)
    setError('')
    setMessage('')
    try {
      await send('/api/store/social-posts', 'PATCH', { id: post.id, active: !post.active })
      setMessage(post.active ? 'Item hidden from the website.' : 'Item published on the website.')
      void data.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change visibility.')
    } finally {
      setBusyId(null)
    }
  }

  const deletePost = async (post: MediaPost) => {
    if (!window.confirm(`Remove "${post.title || post.url}" from the website gallery?`)) return
    setBusyId(post.id)
    setError('')
    setMessage('')
    try {
      await send(`/api/store/social-posts?id=${post.id}`, 'DELETE')
      setMessage('Item removed from the website gallery.')
      void data.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove that item.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <WorkspaceHero
        eyebrow="Storefront content"
        title="Videos & Reels"
        description="Add individual YouTube videos and Instagram Reels. Choose which ones appear on your homepage and set their order."
      />

      {message && <Notice tone="success">{message}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
      {data.error && <Notice tone="danger">{data.error}</Notice>}

      <Card>
        <SectionHeading
          title="Add a video or Reel"
          description="Paste a YouTube video/Short link or an Instagram Reel link. Public links are embedded on the storefront."
        />
        <form onSubmit={addPost} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Video or Reel URL">
              <Input
                type="url"
                required
                value={draft.url}
                onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                placeholder="https://youtu.be/... or https://www.instagram.com/reel/..."
              />
            </Field>
          </div>
          <Field label="Display title" hint="Optional · shown below the video">
            <Input
              maxLength={120}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              placeholder="e.g. New bridal collection"
            />
          </Field>
          <Field label="Display order" hint="Smaller numbers appear first">
            <Input
              type="number"
              min="0"
              max="9999"
              step="1"
              value={draft.displayOrder}
              onChange={(event) => setDraft({ ...draft, displayOrder: event.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" variant="gold" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              {busy ? 'Adding…' : 'Add to website'}
            </Button>
          </div>
        </form>
      </Card>

      <section>
        <SectionHeading
          title={`${posts.length} ${posts.length === 1 ? 'item' : 'items'}`}
          description="Hidden items remain saved here and can be published again at any time."
        />

        {data.isLoading ? (
          <div className="mt-4 grid gap-3">
            {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-secondary/60" />)}
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon={CirclePlay} title="No videos or Reels yet" description="Add a YouTube or Instagram link above to show it on the homepage." />
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {posts.map((post) => (
              <li key={post.id} className="business-list-row rounded-2xl p-4 sm:p-5">
                {editingId === post.id ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field label="Video or Reel URL">
                        <Input type="url" required value={editDraft.url} onChange={(event) => setEditDraft({ ...editDraft, url: event.target.value })} />
                      </Field>
                    </div>
                    <Field label="Display title">
                      <Input maxLength={120} value={editDraft.title} onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })} />
                    </Field>
                    <Field label="Display order">
                      <Input type="number" min="0" max="9999" step="1" value={editDraft.displayOrder} onChange={(event) => setEditDraft({ ...editDraft, displayOrder: event.target.value })} />
                    </Field>
                    <div className="flex gap-2 sm:col-span-2">
                      <Button variant="gold" disabled={busyId === post.id} onClick={() => void saveEdit(post)}>
                        {busyId === post.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save
                      </Button>
                      <Button variant="outline" disabled={busyId === post.id} onClick={() => setEditingId(null)}>
                        <X className="size-4" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                      {post.platform === 'YOUTUBE' ? <CirclePlay className="size-5" /> : <AtSign className="size-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{post.title || (post.platform === 'YOUTUBE' ? 'YouTube video' : 'Instagram Reel')}</p>
                        <Badge tone={post.active ? 'success' : 'neutral'}>{post.active ? 'Published' : 'Hidden'}</Badge>
                        <Badge>{post.platform === 'YOUTUBE' ? 'YouTube' : 'Instagram'}</Badge>
                      </div>
                      <a href={post.url} target="_blank" rel="noreferrer" className="mt-1 block truncate text-xs text-muted-foreground hover:underline">
                        {post.url}
                      </a>
                      <p className="mt-1 text-[11px] text-muted-foreground">Display order: {post.displayOrder}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button variant="outline" disabled={busyId === post.id} onClick={() => void togglePost(post)}>
                        {busyId === post.id ? <Loader2 className="size-4 animate-spin" /> : post.active ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        {post.active ? 'Hide' : 'Publish'}
                      </Button>
                      <Button variant="outline" disabled={busyId === post.id} onClick={() => startEdit(post)}>
                        <Pencil className="size-4" /> Edit
                      </Button>
                      <Button variant="outline" disabled={busyId === post.id} onClick={() => void deletePost(post)}>
                        <Trash2 className="size-4" /> Remove
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
