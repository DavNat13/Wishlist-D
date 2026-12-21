// src/components/ProductSearch/ProductSearch.tsx
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle, Search, X } from 'lucide-react'
import { useScrollLock } from '../../hooks/useScrollLock'
import { searchProducts } from '../../lib/api'
import type { SearchOffer } from '../../types'
import { ProductSearchRow } from './ProductSearchRow'
import './ProductSearch.css'

interface Props {
  onClose: () => void
  onPick: (offer: SearchOffer) => void
}

function failedLabel(names: string[]): string {
  if (names.length <= 4) return names.join(', ')
  return `${names.slice(0, 4).join(', ')} y ${names.length - 4} más`
}

export function ProductSearch({ onClose, onPick }: Props) {
  const [query, setQuery] = useState('')
  const [offers, setOffers] = useState<SearchOffer[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const latest = useRef(0)
  const lastRun = useRef('')
  useScrollLock()

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    return () => previous?.focus()
  }, [])

  async function runSearch(value: string) {
    const clean = value.trim()
    if (clean.length < 3) return
    const ticket = ++latest.current
    lastRun.current = clean
    setBusy(true)
    setError('')
    try {
      const result = await searchProducts({ name: clean })
      if (ticket !== latest.current) return
      setOffers(result.offers)
      setFailed(result.failed)
      setSearched(true)
    } catch {
      if (ticket !== latest.current) return
      setError('No se pudo completar la búsqueda. Prueba de nuevo.')
      setFailed([])
    } finally {
      if (ticket === latest.current) setBusy(false)
    }
  }

  useEffect(() => {
    const clean = query.trim()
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

  function submit(event: FormEvent) {
    event.preventDefault()
    void runSearch(query)
  }

  const cheapest = offers.length ? Math.min(...offers.map((offer) => offer.price)) : 0
  const bestIndex = offers.findIndex((offer) => offer.price === cheapest)

  return (
    <div className="finder" role="dialog" aria-modal="true" aria-labelledby="finder-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose(); return }
        if (event.key !== 'Tab') return
        const elements = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href]')
        if (!elements?.length) { event.preventDefault(); return }
        const first = elements[0], last = elements[elements.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }}>
      <div className="finder__backdrop" aria-hidden="true" onClick={onClose} />
      <div className="finder__panel" ref={panel}>
        <header className="finder__head">
          <div>
            <h2 id="finder-title" className="finder__title">Buscar producto por nombre</h2>
            <p className="finder__sub">Compara precios en las tiendas disponibles y agrega la oferta que elijas.</p>
          </div>
          <button className="modal__close" type="button" onClick={onClose} aria-label="Cerrar">
            <X size={17} />
          </button>
        </header>
        <form className="finder__form" onSubmit={submit}>
          <div className="finder__field">
            <Search size={17} className="finder__icon" aria-hidden="true" />
            <label className="sr-only" htmlFor="finder-q">Nombre del producto</label>
            <input id="finder-q" ref={inputRef} className="input finder__input" value={query} autoComplete="off"
              placeholder="Ej: taladro makita, perfume 100 ml, zapatillas running"
              onChange={(event) => setQuery(event.target.value)} />
          </div>
          <button className="btn btn--primary" type="submit" disabled={busy || query.trim().length < 3}>
            {busy ? <LoaderCircle size={15} className="spin" /> : <Search size={15} />}
            {busy ? 'Buscando…' : 'Buscar'}
          </button>
        </form>
        <div className="finder__meta" role="status" aria-live="polite">
          {query.trim().length < 3 ? 'Escribe al menos 3 letras para buscar.' : null}
          {query.trim().length >= 3 && busy ? 'Buscando ofertas en las tiendas…' : null}
          {query.trim().length >= 3 && !busy && error ? error : null}
          {query.trim().length >= 3 && !busy && !error && searched && offers.length
            ? `${offers.length} ${offers.length === 1 ? 'oferta' : 'ofertas'} · ordenadas por coincidencia y precio`
            : null}
          {query.trim().length >= 3 && !busy && !error && searched && !offers.length
            ? 'Sin resultados para esa búsqueda. Prueba con menos palabras o con el modelo.'
            : null}
        </div>
        {failed.length && !busy ? (
          <p className="finder__failed">Sin respuesta de: {failedLabel(failed)}</p>
        ) : null}
        <div className="finder__body">
          {offers.length ? (
            <ul className="finder__list">
              {offers.map((offer, index) => (
                <ProductSearchRow key={`${offer.store}|${offer.seller}|${offer.url}`} offer={offer}
                  best={index === bestIndex} onPick={onPick} />
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  )
}
