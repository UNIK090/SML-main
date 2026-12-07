'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

const STORAGE_KEY = 'sml-recently-viewed'
const MAX_RECENT = 12

type RecentlyViewed = {
  codes: number[]
  record: (code: number) => void
}

const RecentlyViewedContext = createContext<RecentlyViewed | null>(null)

function readCodes(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return [...new Set(parsed.map(Number).filter((code) => Number.isInteger(code) && code > 0))].slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

export function RecentlyViewedProvider({ children }: { children: ReactNode }) {
  const [codes, setCodes] = useState<number[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setCodes(readCodes())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(codes))
    } catch {
      // The list remains available for this session when storage is disabled.
    }
  }, [codes, ready])

  const record = useCallback((code: number) => {
    if (!Number.isInteger(code) || code <= 0) return
    setCodes((current) => [code, ...current.filter((saved) => saved !== code)].slice(0, MAX_RECENT))
  }, [])

  const value = useMemo(() => ({ codes, record }), [codes, record])
  return <RecentlyViewedContext.Provider value={value}>{children}</RecentlyViewedContext.Provider>
}

export function useRecentlyViewed(): RecentlyViewed {
  const context = useContext(RecentlyViewedContext)
  if (!context) throw new Error('useRecentlyViewed must be used inside RecentlyViewedProvider')
  return context
}
