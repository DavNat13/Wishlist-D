// src/components/ItemCard/ItemCardActions.tsx
import type { MouseEvent } from 'react'
import { Check, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import type { Item } from '../../types'

interface Props {
  item: Item
  onToggleBought: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}

export function ItemCardActions({ item, onToggleBought, onEdit, onDelete }: Props) {
  function run(event: MouseEvent, action: () => void) {
    event.stopPropagation()
    action()
  }

  return (
    <div className="card__buttons">
      <button
        className="mini"
        onClick={(event) => run(event, () => onToggleBought(item))}
        aria-label={item.bought ? 'Marcar pendiente' : 'Marcar comprado'}
        title={item.bought ? 'Marcar pendiente' : 'Marcar comprado'}
      >
        {item.bought ? <RotateCcw size={14} /> : <Check size={14} />}
      </button>
      <button
        className="mini"
        onClick={(event) => run(event, () => onEdit(item))}
        aria-label="Editar"
        title="Editar"
      >
        <Pencil size={14} />
      </button>
      <button
        className="mini mini--danger"
        onClick={(event) => run(event, () => onDelete(item))}
        aria-label="Eliminar"
        title="Eliminar"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
