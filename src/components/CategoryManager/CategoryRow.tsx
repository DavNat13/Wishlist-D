// src/components/CategoryManager/CategoryRow.tsx
import { ArrowDown, ArrowUp, Star, Trash2 } from 'lucide-react'
import type { Category } from '../../types'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'

interface Props {
  category: Category
  first: boolean
  last: boolean
  used: boolean
  canDelete: boolean
  onPatch: (change: Partial<Category>) => void
  onFavorite: () => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}

export function CategoryRow({
  category,
  first,
  last,
  used,
  canDelete,
  onPatch,
  onFavorite,
  onMove,
  onRemove,
}: Props) {
  return (
    <li className="cat">
      <input
        className="cat__color"
        type="color"
        value={category.color}
        onChange={(event) => onPatch({ color: event.target.value })}
        aria-label="Color"
      />
      <span className="cat__icon" style={{ color: category.color }}>
        <CategoryIcon name={category.name} size={15} />
      </span>
      <input
        className="input cat__name"
        value={category.name}
        onChange={(event) => onPatch({ name: event.target.value })}
      />
      <button
        className={`cat__btn ${category.favorite ? 'is-on' : ''}`}
        onClick={onFavorite}
        aria-pressed={category.favorite}
        title="Categoría favorita"
      >
        <Star size={14} fill={category.favorite ? 'currentColor' : 'none'} />
      </button>
      <button className="cat__btn" onClick={() => onMove(-1)} disabled={first} title="Subir">
        <ArrowUp size={14} />
      </button>
      <button className="cat__btn" onClick={() => onMove(1)} disabled={last} title="Bajar">
        <ArrowDown size={14} />
      </button>
      <button
        className="cat__btn cat__btn--danger"
        onClick={onRemove}
        disabled={!canDelete}
        title={used ? 'Tiene artículos' : 'Eliminar'}
      >
        <Trash2 size={14} />
      </button>
    </li>
  )
}
