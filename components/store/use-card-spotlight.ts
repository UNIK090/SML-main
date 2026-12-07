'use client'

// The pointer spotlight on storefront cards.
//
// Every product card is a `position: relative` box whose ::before paints a warm
// radial glow at (--mx, --my). This hook keeps those two variables pointed at
// the cursor, per card, without a React re-render: one delegated `pointermove`
// listener on the document writes the variables of whichever card the pointer is
// over, so a grid of a hundred cards still costs one listener.
//
// Coalesced to one write per animation frame — a fast mouse fires pointermove
// far more often than the screen repaints, and setting two custom properties per
// event on a large grid is exactly how a hover effect becomes a stutter.
//
// Skipped entirely for touch devices (there is no pointer to follow) and under
// `prefers-reduced-motion`.

import { useEffect } from 'react'

export function useCardSpotlight() {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return

    let queued = false
    let card: HTMLElement | null = null
    let x = 0
    let y = 0

    const paint = () => {
      queued = false
      if (!card) return
      const rect = card.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      card.style.setProperty('--mx', `${((x - rect.left) / rect.width) * 100}%`)
      card.style.setProperty('--my', `${((y - rect.top) / rect.height) * 100}%`)
    }

    const onMove = (event: PointerEvent) => {
      const target = event.target as Element | null
      const next = target?.closest<HTMLElement>('.sf-card') ?? null
      if (next !== card) {
        card = next
        // A fresh card starts with its glow centred until the first move lands.
        card?.style.setProperty('--mx', '50%')
        card?.style.setProperty('--my', '0%')
      }
      if (!card) return
      x = event.clientX
      y = event.clientY
      if (queued) return
      queued = true
      window.requestAnimationFrame(paint)
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      document.removeEventListener('pointermove', onMove)
    }
  }, [])
}
