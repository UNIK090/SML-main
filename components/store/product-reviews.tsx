'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { useApi } from '@/lib/use-api'

type Review = {
  id: number
  customerName: string
  rating: number
  reviewText: string
  createdAt: string
}

type ReviewData = {
  reviews: Review[]
  reviewCount: number
  averageRating: number
}

export default function ProductReviews({ code }: { code: number }) {
  const data = useApi<ReviewData>(`/api/store/reviews?code=${code}`)
  const [customerName, setCustomerName] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [rating, setRating] = useState(5)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch('/api/store/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, customerName, rating, reviewText }),
      })
      const result: { error?: string } = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Could not submit your review.')
        return
      }
      setCustomerName('')
      setReviewText('')
      setRating(5)
      setMessage('Thank you. Your review will appear after the shop approves it.')
      void data.refresh()
    } catch {
      setError('Could not reach the shop. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const summary = data.data
  return (
    <section className="sf-card mt-8 rounded-2xl p-5 sm:p-6" aria-labelledby="product-reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="product-reviews-title" className="text-base font-semibold">Customer reviews</h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--sf-muted)' }}>
            {summary?.reviewCount
              ? `${summary.averageRating.toFixed(1)} out of 5 · ${summary.reviewCount} ${summary.reviewCount === 1 ? 'review' : 'reviews'}`
              : 'No approved reviews yet. Be the first to share your experience.'}
          </p>
        </div>
        {summary?.reviewCount ? (
          <div className="flex items-center gap-1" aria-label={`${summary.averageRating.toFixed(1)} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} className={`size-4 ${index < Math.round(summary.averageRating) ? 'fill-current' : ''}`} style={{ color: 'var(--sf-gold-deep)' }} />
            ))}
          </div>
        ) : null}
      </div>

      {data.error && <p className="mt-3 text-xs text-red-700">{data.error}</p>}
      {summary?.reviews.length ? (
        <ul className="mt-4 divide-y divide-[var(--sf-line)]">
          {summary.reviews.map((review) => (
            <li key={review.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{review.customerName}</p>
                <span className="text-[10px]" style={{ color: 'var(--sf-muted)' }}>
                  {new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(review.createdAt))}
                </span>
              </div>
              <div className="mt-1 flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} className={`size-3 ${index < review.rating ? 'fill-current' : ''}`} style={{ color: 'var(--sf-gold-deep)' }} />
                ))}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{review.reviewText}</p>
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={submit} className="mt-5 grid gap-3 border-t border-[var(--sf-line)] pt-5">
        <h3 className="text-sm font-semibold">Write a review</h3>
        <label className="grid gap-1.5 text-xs">
          <span>Your name</span>
          <input
            required
            minLength={2}
            maxLength={60}
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm"
          />
        </label>
        <fieldset>
          <legend className="text-xs">Your rating</legend>
          <div className="mt-1 flex gap-1">
            {Array.from({ length: 5 }, (_, index) => {
              const value = index + 1
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} star${value === 1 ? '' : 's'}`}
                  aria-pressed={rating === value}
                  onClick={() => setRating(value)}
                  className="rounded p-1 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <Star className={`size-5 ${index < rating ? 'fill-current' : ''}`} style={{ color: 'var(--sf-gold-deep)' }} />
                </button>
              )
            })}
          </div>
        </fieldset>
        <label className="grid gap-1.5 text-xs">
          <span>Your review</span>
          <textarea
            required
            minLength={10}
            maxLength={1000}
            rows={4}
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
          />
          <span style={{ color: 'var(--sf-muted)' }}>{reviewText.length}/1,000 characters (minimum 10)</span>
        </label>
        {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
        {message && <p className="text-xs text-green-800" role="status">{message}</p>}
        <button type="submit" disabled={busy} className="sf-btn sf-btn-gold h-10 w-fit px-4 text-xs disabled:opacity-60">
          {busy ? 'Submitting…' : 'Submit review'}
        </button>
        <p className="text-[10px]" style={{ color: 'var(--sf-muted)' }}>Reviews are checked by the shop before appearing here.</p>
      </form>
    </section>
  )
}
