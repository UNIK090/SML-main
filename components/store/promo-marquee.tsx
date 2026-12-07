'use client'

// The announcement ribbon that runs under the masthead on every storefront
// page.
//
// It is the marketplace's ticker — "free gift packing · order confirmation in
// hours · local delivery options" — said once and set moving, so the
// promises are seen without being read as a paragraph. The set is repeated
// twice so the CSS marquee can loop seamlessly (the track translates by exactly
// half its width); the duplicate is `aria-hidden`, so a screen reader hears the
// list once.
//
// Under `prefers-reduced-motion` the CSS stops the drift and wraps the items
// into a centred, static row — the same words, held still.

import { BadgeCheck, CreditCard, Gem, Gift, Phone, ShieldCheck, Truck } from 'lucide-react'
import { useApi } from '@/lib/use-api'
import type { StoreCatalogue } from '@/lib/types'

const PROMISES = [
  { icon: Gem, text: 'One-gram gold · panchaloha · silver' },
  { icon: CreditCard, text: 'UPI payment option where enabled' },
  { icon: Gift, text: 'Free gift packing on request' },
  { icon: Truck, text: 'Hyderabad delivery · ride fare paid to provider' },
  { icon: ShieldCheck, text: 'Gold-look designs at easy prices' },
  { icon: BadgeCheck, text: 'Checked and packed at the counter' },
]

export default function PromoMarquee() {
  const { data } = useApi<StoreCatalogue>('/api/store/catalogue', { refreshInterval: 120_000 })
  const phone = data?.shop?.phone
  const call = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null

  // The offer, when one is running, leads the ribbon — it is the freshest news.
  const offer = data?.offer ?? null
  const items = [
    ...(offer?.state === 'ACTIVE'
      ? [{ icon: Gem, text: `${offer.title} · ${offer.summary}${offer.code ? ` · code ${offer.code}` : ''}`, href: '/offers' }]
      : []),
    ...PROMISES.map((p) => ({ ...p, href: null as string | null })),
    ...(call ? [{ icon: Phone, text: phone as string, href: call }] : []),
  ]

  const Row = ({ hidden = false }: { hidden?: boolean }) => (
    <div className="flex shrink-0 items-center gap-2.5" aria-hidden={hidden || undefined}>
      {items.map((item, index) => {
        const Icon = item.icon
        const body = (
          <>
            <Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
            <span>{item.text}</span>
          </>
        )
        return (
          <span key={`${item.text}-${index}`} className="flex items-center gap-2.5">
            {item.href ? (
              <a href={item.href} className="ax-marquee-item transition hover:text-white">
                {body}
              </a>
            ) : (
              <span className="ax-marquee-item">{body}</span>
            )}
            <span className="ax-marquee-sep" aria-hidden>
              ◆
            </span>
          </span>
        )
      })}
    </div>
  )

  return (
    <div className="ax-marquee" role="region" aria-label="Shop announcements">
      <div className="ax-marquee-track">
        <Row />
        <Row hidden />
      </div>
    </div>
  )
}
