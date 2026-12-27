// src/components/Compare/CompareDialog.tsx
import { useEffect, useState } from 'react'
import { Columns3, X } from 'lucide-react'
import { useScrollLock } from '../../hooks/useScrollLock'
import type { Category, Item } from '../../types'
import { CompareBody } from './CompareBody'
import './CompareDialog.css'
import './CompareTable.css'
import './CompareDialog.mobile.css'

interface Props {
  items: Item[]
  categories: Category[]
  onClose: () => void
  onRemove: (id: string) => void
}

export function CompareDialog({ items, categories, onClose, onRemove }: Props) {
  const [onlyDiff, setOnlyDiff] = useState(false)
  useScrollLock()

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="compare" role="dialog" aria-modal="true" aria-label="Comparador de productos">
      <div className="compare__backdrop" aria-hidden="true" onClick={onClose} />
      <div className="compare__panel">
        <header className="compare__head">
          <div className="compare__heading">
            <span className="compare__icon"><Columns3 size={16} /></span>
            <div>
              <h2 className="compare__title">Comparador de productos</h2>
              <p className="compare__sub">Precio, características y especificaciones lado a lado</p>
            </div>
          </div>
          <div className="compare__tools">
            <button
              type="button"
              className={`btn btn--sm ${onlyDiff ? 'is-active' : ''}`}
              aria-pressed={onlyDiff}
              onClick={() => setOnlyDiff(!onlyDiff)}
            >
              Solo diferencias
            </button>
            <button className="compare__close" type="button" onClick={onClose} aria-label="Cerrar comparador">
              <X size={17} />
            </button>
          </div>
        </header>
        <div className="compare__scroll">
          <table className="compare__table">
            <thead>
              <tr>
                <th className="compare__corner" scope="col">Dato</th>
                {items.map((item) => (
                  <th className="compare__product" scope="col" key={item.id}>
                    <button
                      className="compare__remove"
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Quitar ${item.name} del comparador`}
                    >
                      <X size={13} />
                    </button>
                    <span className="compare__thumb">
                      {item.image ? <img src={item.image} alt="" /> : item.name.slice(0, 1)}
                    </span>
                    <span className="compare__name">{item.name}</span>
                    <span className="compare__store">{item.store || 'Sin tienda'}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <CompareBody items={items} categories={categories} onlyDiff={onlyDiff} />
          </table>
        </div>
      </div>
    </div>
  )
}
