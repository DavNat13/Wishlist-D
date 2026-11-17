// src/components/FilterBar/FilterBar.tsx
import type { CSSProperties } from 'react'
import { Settings2, Star } from 'lucide-react'
import { PRODUCT_LABELS, PRODUCT_TYPES } from '../../../shared/productTypes'
import type { ProductType } from '../../types'
import type { Filters, SortKey } from '../../lib/selectors'
import type { Category } from '../../types'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'
import './FilterBar.css'

interface Props {
  categories: Category[]
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  onManage: () => void
}

const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: 'recent', label: 'Recientes' },
  { value: 'priority', label: 'Favoritos' },
  { value: 'price-asc', label: 'Precio ↑' },
  { value: 'price-desc', label: 'Precio ↓' },
  { value: 'target', label: 'Fecha objetivo' },
]

export function FilterBar({ categories, filters, onChange, onManage }: Props) {
  const ordered = [...categories].sort(
    (a, b) => Number(b.favorite) - Number(a.favorite) || a.order - b.order,
  )
  return (
    <div className="filters">
      <div className="chips">
        <button
          className={`chip ${filters.categoryId === 'all' ? 'is-active' : ''}`}
          onClick={() => onChange({ categoryId: 'all' })}
        >
          Todas
        </button>
        {ordered.map((category) => (
          <button
            key={category.id}
            className={`chip ${filters.categoryId === category.id ? 'is-active' : ''}`}
            style={{ '--chip': category.color } as CSSProperties}
            onClick={() => onChange({ categoryId: category.id })}
          >
            <CategoryIcon name={category.name} size={14} />
            {category.name}
            {category.favorite ? <Star className="chip__star" size={12} /> : null}
          </button>
        ))}
        <button className="chip chip--ghost" onClick={onManage}>
          <Settings2 size={14} /> Categorías
        </button>
      </div>
      <div className="filters__right">
        <button
          className={`chip ${filters.favoritesOnly ? 'is-active' : ''}`}
          onClick={() => onChange({ favoritesOnly: !filters.favoritesOnly })}
        >
          <Star size={14} /> Favoritos
        </button>
        <select
          className="select filters__select"
          value={filters.type}
          onChange={(event) => onChange({ type: event.target.value as ProductType | 'all' })}
          aria-label="Tipo de producto"
        >
          <option value="all">Todos los tipos</option>
          {PRODUCT_TYPES.map((type) => (
            <option key={type} value={type}>{PRODUCT_LABELS[type]}</option>
          ))}
        </select>
        <select
          className="select filters__select"
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as SortKey })}
          aria-label="Ordenar"
        >
          {SORTS.map((sort) => (
            <option key={sort.value} value={sort.value}>{sort.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
