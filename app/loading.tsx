import { Gem } from 'lucide-react'
import { BrandMark, BrandName } from '@/components/brand-lockup'

export default function Loading() {
  return (
    <main className="sf-route-loader" role="status" aria-label="Loading SRI MAHA LAXMI JEWELLERS">
      <span className="sf-loader-emblem" aria-hidden="true">
        <span className="sf-loader-orbit" />
        <Gem className="sf-loader-gem" size={35} strokeWidth={1.25} />
      </span>
      <div className="flex items-center gap-3">
        <BrandMark name="SRI MAHA LAXMI JEWELLERS" src="/api/brand?kind=logo" className="size-10 rounded-xl" />
        <BrandName name="SRI MAHA LAXMI JEWELLERS" className="sf-loader-name" />
      </div>
      <p className="sf-loader-caption">Preparing your collection</p>
      <span className="sf-loader-track" aria-hidden="true">
        <span className="sf-loader-progress" />
      </span>
      <span className="sr-only">Loading…</span>
    </main>
  )
}
