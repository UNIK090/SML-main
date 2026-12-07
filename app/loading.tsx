import { Gem } from 'lucide-react'

export default function Loading() {
  return (
    <main className="sf-route-loader" role="status" aria-label="Loading SRI MAHA LAXMI JEWELLERS">
      <span className="sf-loader-emblem" aria-hidden="true">
        <span className="sf-loader-orbit" />
        <Gem className="sf-loader-gem" size={35} strokeWidth={1.25} />
      </span>
      <p className="sf-loader-name">SRI MAHA LAXMI JEWELLERS</p>
      <p className="sf-loader-caption">Preparing your collection</p>
      <span className="sf-loader-track" aria-hidden="true">
        <span className="sf-loader-progress" />
      </span>
      <span className="sr-only">Loading…</span>
    </main>
  )
}
