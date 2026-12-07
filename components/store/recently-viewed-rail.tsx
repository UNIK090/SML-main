'use client'

import { History } from 'lucide-react'
import ProductCard from '@/components/store/product-card'
import { useRecentlyViewed } from '@/components/store/recently-viewed'
import type { StoreProduct } from '@/lib/types'

export default function RecentlyViewedRail({
  products,
  whatsapp,
  shopName,
}: {
  products: StoreProduct[]
  whatsapp?: string | null
  shopName?: string | null
}) {
  const { codes } = useRecentlyViewed()
  const byCode = new Map(products.map((product) => [product.code, product]))
  const recent = codes.map((code) => byCode.get(code)).filter((product): product is StoreProduct => Boolean(product))

  if (recent.length === 0) return null

  return (
    <section className="mt-12 border-t border-line pt-9" aria-labelledby="recently-viewed-title">
      <header className="mb-5">
        <p className="sf-eyebrow"><History className="size-3.5" /> Pick up where you left off</p>
        <h2 id="recently-viewed-title" className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
          Recently viewed
        </h2>
      </header>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {recent.map((product, index) => (
          <li key={product.code} className="w-44 shrink-0 snap-start sm:w-auto">
            <ProductCard product={product} index={index} whatsapp={whatsapp} shopName={shopName} />
          </li>
        ))}
      </ul>
    </section>
  )
}
