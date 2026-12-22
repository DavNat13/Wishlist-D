// src/hooks/useRecentSearches.ts
import { useCallback, useState } from 'react'

const KEY = 'wl-recent-searches'
const MAX = 5

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return []
    return list.filter((entry): entry is string => typeof entry === 'string' && entry.length >= 3).slice(0, MAX)
  } catch {
    return []
  }
}

function store(list: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    return
  }
}

export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>(read)

  const remember = useCallback((term: string) => {
    const clean = term.trim().replace(/\s+/g, ' ')
    if (clean.length < 3) return
    setRecent((previous) => {
      const next = [clean, ...previous.filter((entry) => entry.toLowerCase() !== clean.toLowerCase())].slice(0, MAX)
      store(next)
      return next
    })
  }, [])

  return { recent, remember }
}
