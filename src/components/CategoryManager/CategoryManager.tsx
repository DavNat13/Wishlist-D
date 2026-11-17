// src/components/CategoryManager/CategoryManager.tsx
import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { Category } from '../../types'
import { useScrollLock } from '../../hooks/useScrollLock'
import { CategoryRow } from './CategoryRow'
import './CategoryManager.css'

interface Props {
  categories: Category[]
  usage: Record<string, number>
  onClose: () => void
  onSave: (categories: Category[]) => Promise<void>
}

const COLORS = ['#5B8DEF', '#34D399', '#F59E0B', '#A78BFA', '#FB923C', '#F472B6', '#94A3B8']

export function CategoryManager({ categories, usage, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<Category[]>(() => [...categories].sort((a, b) => a.order - b.order))
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  useScrollLock()

  function patch(id: string, change: Partial<Category>) {
    setDraft((current) => current.map((category) => (
      category.id === id ? { ...category, ...change } : category
    )))
  }

  function move(id: string, direction: -1 | 1) {
    setDraft((current) => {
      const list = [...current]
      const index = list.findIndex((category) => category.id === id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= list.length) return current
      const swapped = [list[target], list[index]]
      list[index] = swapped[0]
      list[target] = swapped[1]
      return list.map((category, order) => ({ ...category, order }))
    })
  }

  function favorite(id: string) {
    setDraft((current) => current.map((category) => ({
      ...category,
      favorite: category.id === id ? !category.favorite : false,
    })))
  }

  function add() {
    const value = name.trim()
    if (!value) return
    const color = COLORS[draft.length % COLORS.length]
    setDraft((current) => [
      ...current,
      { id: `cat-${Date.now()}`, name: value, color, favorite: false, order: current.length },
    ])
    setName('')
  }

  function remove(id: string) {
    if ((usage[id] ?? 0) > 0 || draft.length <= 1) return
    setDraft((current) => current
      .filter((category) => category.id !== id)
      .map((category, order) => ({ ...category, order })))
  }

  async function save() {
    setBusy(true)
    try {
      await onSave(draft.map((category, order) => ({ ...category, order })))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Categorías">
      <div className="modal__backdrop" aria-hidden="true" />
      <div className="modal__panel">
        <header className="modal__head">
          <h2 className="modal__title">Categorías</h2>
          <button className="modal__close" type="button" onClick={onClose} aria-label="Cerrar">
            <X size={17} />
          </button>
        </header>
        <ul className="cats">
          {draft.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              first={index === 0}
              last={index === draft.length - 1}
              used={(usage[category.id] ?? 0) > 0}
              canDelete={(usage[category.id] ?? 0) === 0 && draft.length > 1}
              onPatch={(change) => patch(category.id, change)}
              onFavorite={() => favorite(category.id)}
              onMove={(direction) => move(category.id, direction)}
              onRemove={() => remove(category.id)}
            />
          ))}
        </ul>
        <div className="cats__add">
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                add()
              }
            }}
            placeholder="Nueva categoría"
          />
          <button className="btn btn--sm" type="button" onClick={add} disabled={!name.trim()}>
            <Plus size={15} /> Añadir
          </button>
        </div>
        <footer className="modal__foot">
          <span className="cats__hint">La favorita se fija primero y su color tiñe sus artículos.</span>
          <div className="modal__buttons">
            <button className="btn" type="button" onClick={onClose}>Cancelar</button>
            <button className="btn btn--primary" type="button" onClick={save} disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
