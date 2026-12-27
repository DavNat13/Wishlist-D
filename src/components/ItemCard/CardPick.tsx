// src/components/ItemCard/CardPick.tsx
import { Columns3 } from 'lucide-react'
import './CardPick.css'

interface Props {
  name: string
  selected: boolean
  onToggle: () => void
}

export function CardPick({ name, selected, onToggle }: Props) {
  return (
    <button
      type="button"
      className={`card__pick ${selected ? 'is-on' : ''}`}
      aria-pressed={selected}
      aria-label={selected ? `Quitar ${name} del comparador` : `Añadir ${name} al comparador`}
      title={selected ? 'Quitar del comparador' : 'Añadir al comparador de productos'}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      <Columns3 size={14} />
      <span>{selected ? 'En comparador' : 'Comparar'}</span>
    </button>
  )
}
