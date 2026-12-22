// src/components/ProductSearch/ProductSearch.tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle, Search, X } from 'lucide-react'
import { useFinderSearch } from '../../hooks/useFinderSearch'
import { useScrollLock } from '../../hooks/useScrollLock'
import { arrangeOffers, cheapestPrice, finderStores } from '../../lib/finder'
import { totalOf } from '../../lib/lowestPrice'
import type { FinderSort } from '../../lib/finder'
import type { SearchOffer } from '../../types'
import { FinderIntro } from './FinderIntro'
import { FinderSkeleton } from './FinderSkeleton'
import { FinderToolbar } from './FinderToolbar'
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
  const { query, setQuery, clean, offers, failed, busy, searched, error, recent, runSearch, pick } = useFinderSearch()
  const [store, setStore] = useState('all')
  const [sort, setSort] = useState<FinderSort>('relevance')
  const inputRef = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useScrollLock()

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    return () => previous?.focus()
  }, [])

  useEffect(() => {
    setStore('all')
  }, [offers])

  const stores = useMemo(() => finderStores(offers), [offers])
  const visible = useMemo(() => arrangeOffers(offers, store, sort), [offers, store, sort])
  const cheapest = useMemo(() => cheapestPrice(offers), [offers])

  function submit(event: FormEvent) {
    event.preventDefault()
    void runSearch(query)
  }

  return (
    <div className="finder" role="dialog" aria-modal="true" aria-labelledby="finder-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose(); return }
        if (event.key !== 'Tab') return
        const elements = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href], select:not(:disabled)')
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
          <button className="btn btn--primary" type="submit" disabled={busy || clean.length < 3}>
            {busy ? <LoaderCircle size={15} className="spin" /> : <Search size={15} />}
            {busy ? 'Buscando…' : 'Buscar'}
          </button>
        </form>
        <div className="finder__meta" role="status" aria-live="polite">
          {clean.length < 3 ? 'Escribe al menos 3 letras para buscar.' : null}
          {clean.length >= 3 && busy ? 'Buscando ofertas en las tiendas…' : null}
          {clean.length >= 3 && !busy && error ? error : null}
        </div>
        {failed.length && !busy ? (
          <p className="finder__failed">Sin respuesta de: {failedLabel(failed)}</p>
        ) : null}
        <div className="finder__body">
          {busy && !offers.length ? <FinderSkeleton /> : null}
          {!busy && !offers.length && (!searched || error) ? <FinderIntro recent={recent} onPick={pick} /> : null}
          {!busy && !offers.length && searched && !error ? (
            <div className="finder__empty">
              <strong>Sin coincidencias</strong>
              <p>Prueba con el modelo o con menos palabras. También puedes revisar la ortografía.</p>
            </div>
          ) : null}
          {offers.length ? (
            <>
              <FinderToolbar total={offers.length} stores={stores} store={store} sort={sort}
                onStore={setStore} onSort={setSort} />
              <ul className="finder__list">
                {visible.map((offer) => (
                  <ProductSearchRow key={`${offer.store}|${offer.seller ?? ''}|${offer.url}`} offer={offer}
                    best={totalOf(offer.price, offer.shipping) === cheapest} onPick={onPick} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
