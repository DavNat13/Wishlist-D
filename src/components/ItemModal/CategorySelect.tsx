// src/components/ItemModal/CategorySelect.tsx
import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { NewCategory } from '../../lib/api'
import type { Category } from '../../types'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'
import { NEW_CATEGORY } from './draft'

const COLORS = ['#0033A0', '#34D399', '#F59E0B', '#A78BFA', '#FB923C', '#F472B6', '#94A3B8']

interface Props {
  categories: Category[]
  value: string
  pending: NewCategory | null
  onSelect: (id: string) => void
  onCreate: (category: NewCategory) => void
}

export function CategorySelect({ categories, value, pending, onSelect, onCreate }: Props) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])

  function create() {
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate({ name: trimmed, color })
    setName('')
    setOpen(false)
  }

  return (
    <div className="field field--wide">
      <span className="field__label">Categoría</span>
      <div className="catpick">
        <select
          className="select"
          value={value}
          onChange={(event) => {
            if (event.target.value === '__add__') setOpen(true)
            else onSelect(event.target.value)
          }}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
          {pending ? <option value={NEW_CATEGORY}>{pending.name} (nueva)</option> : null}
          <option value="__add__">+ Nueva categoría…</option>
        </select>
        <button className="btn btn--sm catpick__add" type="button" onClick={() => setOpen((current) => !current)}>
          <Plus size={15} /> Nueva
        </button>
      </div>
      {open ? (
        <div className="catnew">
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre de la categoría"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                create()
              }
            }}
          />
          <div className="catnew__colors">
            {COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={`catnew__dot ${color === option ? 'is-on' : ''}`}
                style={{ background: option }}
                onClick={() => setColor(option)}
                aria-label={`Color ${option}`}
              />
            ))}
          </div>
          <div className="catnew__actions">
            <span className="catnew__preview">
              <CategoryIcon name={name || 'Nueva'} size={15} />
              {name || 'Nueva categoría'}
            </span>
            <button className="btn btn--sm btn--primary" type="button" onClick={create} disabled={!name.trim()}>
              Crear
            </button>
          </div>
        </div>
      ) : (
        pending ? <p className="catpick__hint">Se guardará con el artículo: {pending.name}</p> : null
      )}
    </div>
  )
}
