'use client'

import { useState } from 'react'
import { Check, Star, X } from 'lucide-react'
import { Badge, EmptyState, Notice, StatCard, WorkspaceHero } from '@/components/ui'
import { useApi } from '@/lib/use-api'

type PendingReview = {
  id: number
  itemId: number
  itemCode: number
  itemName: string
  customerName: string
  rating: number
  reviewText: string
  createdAt: string
}

type ReviewQueue = { reviews: PendingReview[] }

export default function ReviewsSection() {
  const data = useApi<ReviewQueue>('/api/reviews', { refreshInterval: 60_000 })
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const reviews = data.data?.reviews ?? []

  const moderate = async (review: PendingReview, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(review.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: review.id, status }),
      })
      const result: { error?: string } = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Could not update that review.')
        return
      }
      setMessage(status === 'APPROVED' ? 'Review approved and published.' : 'Review rejected.')
      void data.refresh()
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <WorkspaceHero
        eyebrow="Storefront"
        title="Product reviews"
        description="Review customer feedback before it appears on the public product pages."
      />

      <StatCard
        icon={Star}
        label="Awaiting review"
        value={String(reviews.length)}
        hint={reviews.length === 1 ? 'One customer review needs a decision' : 'Customer reviews in the moderation queue'}
        tone={reviews.length ? 'gold' : 'success'}
        loading={data.isLoading}
      />

      {message && <Notice tone="success">{message}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
      {data.error && <Notice tone="danger">{data.error}</Notice>}

      {data.isLoading ? (
        <div className="grid gap-3">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-36 animate-pulse rounded-2xl bg-secondary/60" />)}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews awaiting approval" description="New customer reviews will appear here before being published." />
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((review) => (
            <li key={review.id} className="business-list-row rounded-2xl p-4 sm:p-5">
              <article>
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{review.itemName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Item #{review.itemCode} · {review.customerName} · {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(review.createdAt))}
                    </p>
                  </div>
                  <Badge tone="gold">{review.rating} / 5 stars</Badge>
                </header>
                <div className="mt-3 flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} className={`size-3.5 ${index < review.rating ? 'fill-current text-gold-deep' : 'text-muted-foreground/30'}`} />
                  ))}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{review.reviewText}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void moderate(review, 'APPROVED')}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-medium text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Check className="size-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void moderate(review, 'REJECTED')}
                    className="flex h-9 items-center gap-1.5 rounded-xl border-hairline px-3 text-xs font-medium text-muted-foreground transition hover:bg-secondary disabled:opacity-60"
                  >
                    <X className="size-3.5" /> Reject
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
