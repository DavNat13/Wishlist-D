// src/hooks/useFinderSearch.ts
import { useEffect, useRef, useState } from 'react'
import { searchProducts } from '../lib/api'
import type { SearchOffer } from '../types'
import { useRecentSearches } from './useRecentSearches'

export function useFinderSearch() {
  const [query, setQuery] = useState('')
  const [offers, setOffers] = useState<SearchOffer[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0)
  const lastRun = useRef('')
  const { recent, remember } = useRecentSearches()
  const clean = query.trim()

  async function runSearch(value: string) {
    const term = value.trim()
    if (term.length < 3) return
    const ticket = ++latest.current
    lastRun.current = term
    setBusy(true)
    setError('')
    try {
      const result = await searchProducts({ name: term })
      if (ticket !== latest.current) return
      setOffers(result.offers)
      setFailed(result.failed)
      setSearched(true)
      if (result.offers.length) remember(term)
    } catch {
      if (ticket !== latest.current) return
      setError('No se pudo completar la búsqueda. Prueba de nuevo.')
      setFailed([])
    } finally {
      if (ticket === latest.current) setBusy(false)
    }
  }

  useEffect(() => {
    if (clean.length < 3) {
      latest.current += 1
      lastRun.current = ''
      setBusy(false)
      setOffers([])
      setFailed([])
      setSearched(false)
      setError('')
      return
    }
    if (clean === lastRun.current) return
    const timer = setTimeout(() => void runSearch(clean), 600)
    return () => clearTimeout(timer)
  }, [query])

  function pick(term: string) {
    setQuery(term)
    lastRun.current = ''
    void runSearch(term)
  }

  return { query, setQuery, clean, offers, failed, busy, searched, error, recent, runSearch, pick }
}
