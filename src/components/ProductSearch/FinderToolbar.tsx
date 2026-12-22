// src/components/ProductSearch/FinderToolbar.tsx
import type { FinderSort, StoreCount } from '../../lib/finder'
import './FinderToolbar.css'

interface Props {
  total: number
  stores: StoreCount[]
  store: string
  sort: FinderSort
  onStore: (store: string) => void
  onSort: (sort: FinderSort) => void
}

export function FinderToolbar({ total, stores, store, sort, onStore, onSort }: Props) {
  const label = total === 1 ? 'oferta' : 'ofertas'
  const places = stores.length === 1 ? '1 tienda' : `${stores.length} tiendas`
  return (
    <div className="finder__toolbar">
      <span className="finder__count" role="status" aria-live="polite">{total} {label} · {places}</span>
      <div className="finder__controls">
        <label>
          <span className="sr-only">Filtrar por tienda</span>
          <select className="select finder__select" value={store} onChange={(event) => onStore(event.target.value)}>
            <option value="all">Todas las tiendas</option>
            {stores.map((entry) => (
              <option key={entry.store} value={entry.store}>{entry.store} ({entry.count})</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Ordenar ofertas</span>
          <select className="select finder__select" value={sort} onChange={(event) => onSort(event.target.value as FinderSort)}>
            <option value="relevance">Mejor coincidencia</option>
            <option value="price-asc">Menor precio</option>
            <option value="price-desc">Mayor precio</option>
          </select>
        </label>
      </div>
    </div>
  )
}
