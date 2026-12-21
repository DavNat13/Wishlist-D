// src/components/EmptyState/EmptyState.tsx
import { PackageCheck, PackageSearch, Plus, SearchX, ShoppingBag } from 'lucide-react'
import './EmptyState.css'

interface Props {
  tab: 'pending' | 'bought'
  filtered: boolean
  onAdd: () => void
  onFind?: () => void
}

export function EmptyState({ tab, filtered, onAdd, onFind }: Props) {
  const Icon = filtered ? SearchX : tab === 'bought' ? PackageCheck : ShoppingBag
  return (
    <div className="empty">
      <span className="empty__mark" aria-hidden="true">
        <Icon size={26} />
      </span>
      <h2 className="empty__title">
        {filtered ? 'Nada coincide con el filtro' : tab === 'bought' ? 'Todavía no compras nada' : 'Tu lista está vacía'}
      </h2>
      <p className="empty__text">
        {filtered
          ? 'Prueba con otra categoría, tipo de producto o limpia la búsqueda.'
          : tab === 'bought'
            ? 'Cuando marques algo como comprado, aparecerá aquí.'
            : 'Añade la primera cosa que te gustaría comprar.'}
      </p>
      {!filtered && tab === 'pending' ? (
        <div className="empty__actions">
          <button className="btn btn--primary" onClick={onAdd}>
            <Plus size={17} /> Añadir artículo
          </button>
          {onFind ? (
            <button className="btn" onClick={onFind}>
              <PackageSearch size={16} /> Buscar por nombre
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
