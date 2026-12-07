'use client'

// "Track an order" landing page.
//
// The customer usually arrives here from the confirmation dialog with the link
// already built, so this is the fallback for anyone who wrote the order number
// down instead. It asks for the number and hands over to the API, which is the
// only thing that can confirm whether the order exists.

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Package, Phone } from 'lucide-react'
import OrderTracker from '@/components/store/order-tracker'
import { useApi } from '@/lib/use-api'
import { telLink, whatsappLink } from '@/lib/store'
import type { Shop } from '@/lib/types'

export default function TrackPage() {
  const { data } = useApi<{ shop: Shop }>('/api/store/catalogue')
  const shop = data?.shop ?? null

  const [orderNumber, setOrderNumber] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [error, setError] = useState('')
  const [tracking, setTracking] = useState<{ orderNumber: string; phoneNumber: string } | null>(null)

  const call = telLink(shop?.phone)
  const whatsapp = whatsappLink(shop?.whatsapp ?? shop?.phone, 'Hello, I would like to check on my order.')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const number = orderNumber.trim().toUpperCase()
    const phone = phoneNumber.trim()
    if (!number) return setError('Enter the order number from your confirmation.')
    if (!phone) return setError('Enter the mobile number used when you placed the order.')
    setError('')
    setTracking({ orderNumber: number, phoneNumber: phone })
  }

  if (tracking) {
    return <OrderTracker orderNumber={tracking.orderNumber} phoneNumber={tracking.phoneNumber} />
  }

  return (
    <main className="sf-canvas flex min-h-screen items-center justify-center px-5 pt-[max(3.5rem,calc(env(safe-area-inset-top)+1.5rem))] pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+1.5rem))]">
      <div className="w-full max-w-lg">
        <Link href="/" className="sf-btn sf-btn-ghost mb-7 h-9 px-4 text-xs">
          <ArrowLeft className="size-3.5" /> Back to the store
        </Link>

        <div className="sf-card p-7 sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-cream" style={{ color: 'var(--sf-gold-deep)' }}>
            <Package className="size-5" strokeWidth={1.5} />
          </span>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Track your order</h1>
          <p className="mt-2 text-sm leading-6">
            Enter your order number and the mobile number used at checkout to view the latest status.
          </p>

          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase" style={{ color: 'var(--sf-heading)' }}>
                Order number
              </span>
              <input
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder="SML-… from your receipt"
                autoCapitalize="characters"
                autoComplete="off"
                className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm uppercase transition focus:border-gold"
                style={{ color: 'var(--sf-heading)' }}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase" style={{ color: 'var(--sf-heading)' }}>
                Mobile number
              </span>
              <input
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="The number you used at checkout"
                className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm transition focus:border-gold"
                style={{ color: 'var(--sf-heading)' }}
              />
              <span className="text-[10px] leading-4" style={{ color: 'var(--sf-muted)' }}>
                Use the same mobile number you provided when placing the order.
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <button type="submit" className="sf-btn sf-btn-gold h-11 w-full text-sm">
              Track my order <ArrowRight className="size-4" />
            </button>
          </form>

          {(call || whatsapp) && (
            <p className="mt-6 border-t border-line pt-5 text-xs leading-6" style={{ color: 'var(--sf-muted)' }}>
              Need help? Contact the shop with your order number.{' '}
              {call && (
                <a href={call} className="inline-flex items-center gap-1 hover:underline" style={{ color: 'var(--sf-maroon)' }}>
                  <Phone className="size-3" /> {shop?.phone}
                </a>
              )}
              {call && whatsapp && ' or '}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="hover:underline" style={{ color: 'var(--sf-maroon)' }}>
                  message us on WhatsApp
                </a>
              )}
              .
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
