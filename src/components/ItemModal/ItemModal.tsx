// src/components/ItemModal/ItemModal.tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import type { NewCategory } from '../../lib/api'
import type { Category } from '../../types'
import { AutoFillField } from './AutoFillField'
import { DetailsFields } from './DetailsFields'
import type { Draft } from './draft'
import { ImageField } from './ImageField'
import './ItemModal.css'
import './ItemModal.form.css'
import './ItemModal.category.css'
import { SpecFields } from './SpecFields'
import { useItemDraft } from './useItemDraft'

interface Props {
  initial: Draft
  categories: Category[]
  onClose: () => void
  onSave: (draft: Draft, newCategory?: NewCategory) => Promise<void>
}

export function ItemModal({ initial, categories, onClose, onSave }: Props) {
  const state = useItemDraft(initial, categories)
  const [busy, setBusy] = useState(false)
  const { draft } = state

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!draft.name.trim()) {
      state.setError('El artículo necesita un nombre')
      return
    }
    setBusy(true)
    try {
      await onSave(draft, state.pendingCategory ?? undefined)
    } catch {
      state.setError('No se pudo guardar')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Artículo">
      <button className="modal__backdrop" onClick={onClose} aria-label="Cerrar" />
      <form className="modal__panel" onSubmit={submit}>
        <header className="modal__head">
          <h2 className="modal__title">{draft.id ? 'Editar artículo' : 'Nuevo artículo'}</h2>
          <button className="modal__close" type="button" onClick={onClose} aria-label="Cerrar">
            <X size={17} />
          </button>
        </header>
        <AutoFillField
          url={draft.url}
          onUrl={(value) => state.set('url', value)}
          onResult={state.apply}
          onError={state.setError}
        />
        <DetailsFields
          draft={draft}
          categories={categories}
          pendingCategory={state.pendingCategory}
          set={state.set}
          onType={state.setType}
          onCategory={state.selectCategory}
          onCreateCategory={state.createCategory}
        />
        <SpecFields
          type={draft.productType}
          specs={draft.specs}
          sizeSystem={draft.sizeSystem}
          size={draft.size}
          onSpecs={(specs) => state.set('specs', specs)}
          onSize={(size) => state.set('size', size)}
        />
        <ImageField image={draft.image} onChange={(value) => state.set('image', value)} onError={state.setError} />
        {state.note ? <p className="modal__note">{state.note}</p> : null}
        {state.error ? <p className="modal__error">{state.error}</p> : null}
        <footer className="modal__foot">
          <label className="check">
            <input
              type="checkbox"
              checked={draft.favorite}
              onChange={(event) => state.set('favorite', event.target.checked)}
            />
            Favorito
          </label>
          <div className="modal__buttons">
            <button className="btn" type="button" onClick={onClose}>Cancelar</button>
            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
