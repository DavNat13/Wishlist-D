// src/components/Compare/CompareBar.tsx
import { Columns3, X } from 'lucide-react'
import { MAX_COMPARE } from '../../lib/compareProducts'
import type { Item } from '../../types'
import './CompareBar.css'
import './CompareBar.mobile.css'

interface Props {
  items: Item[]
  onCompare: () => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function CompareBar({ items, onCompare, onRemove, onClear }: Props) {
  if (!items.length) return null
  return (
    <div className="compare-bar" role="region" aria-label="Productos para comparar">
      <div className="compare-bar__picked">
        <span className="compare-bar__count">{items.length} de {MAX_COMPARE}</span>
        <ul className="compare-bar__list">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="compare-bar__chip"
                onClick={() => onRemove(item.id)}
                aria-label={`Quitar ${item.name} del comparador`}
                title={item.name}
              >
                <span className="compare-bar__thumb">
                  {item.image ? <img src={item.image} alt="" /> : item.name.slice(0, 1)}
                </span>
                <span className="compare-bar__name">{item.name}</span>
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="compare-bar__actions">
        <button type="button" className="btn btn--sm btn--ghost" onClick={onClear}>
          Limpiar
        </button>
        <button type="button" className="btn btn--sm btn--primary" onClick={onCompare} disabled={items.length < 2}>
          <Columns3 size={14} /> Comparar ({items.length})
        </button>
      </div>
    </div>
  )
}
