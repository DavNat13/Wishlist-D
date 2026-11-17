// src/components/ItemDetail/ItemDetailActions.tsx
import { Check, ExternalLink, Pencil, RotateCcw, Star, Trash2 } from 'lucide-react'
import type { Item } from '../../types'

interface Props {
  item: Item
  onEdit: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onDelete: (item: Item) => void
}

export function ItemDetailActions({ item, onEdit, onToggleFavorite, onToggleBought, onDelete }: Props) {
  return (
    <footer className="detail__actions">
      <button
        className={`btn ${item.favorite ? 'is-fav' : ''}`}
        onClick={() => onToggleFavorite(item)}
        aria-pressed={item.favorite}
      >
        <Star size={16} fill={item.favorite ? 'currentColor' : 'none'} />
        Favorito
      </button>
      <button className="btn" onClick={() => onToggleBought(item)}>
        {item.bought ? <RotateCcw size={16} /> : <Check size={16} />}
        {item.bought ? 'Pendiente' : 'Comprado'}
      </button>
      <button className="btn btn--primary" onClick={() => onEdit(item)}>
        <Pencil size={16} /> Editar
      </button>
      {item.url ? (
        <a className="btn" href={item.url} target="_blank" rel="noreferrer">
          <ExternalLink size={16} /> Tienda
        </a>
      ) : null}
      <button className="btn btn--danger detail__delete" onClick={() => onDelete(item)} aria-label="Eliminar">
        <Trash2 size={16} />
      </button>
    </footer>
  )
}
