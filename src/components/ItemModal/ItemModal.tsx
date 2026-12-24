// src/components/ItemModal/ItemModal.tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { isPlaceholderName } from '../../../shared/text'
import type { NewCategory } from '../../lib/api'
import type { Category } from '../../types'
import { useScrollLock } from '../../hooks/useScrollLock'
import { AutoFillField } from './AutoFillField'
import { DetailsFields } from './DetailsFields'
import type { Draft } from './draft'
import { ImageField } from './ImageField'
import { PreviewOffers } from './PreviewOffers'
import './ItemModal.css'
import './ItemModal.form.css'
import './ItemModal.category.css'
import './ItemModal.mobile.css'
import { SpecFields } from './SpecFields'
import { useItemDraft } from './useItemDraft'

interface Props {
  initial: Draft
  categories: Category[]
  onClose: () => void
  onSave: (draft: Draft, newCategory?: NewCategory) => Promise<void>
  onBulk: () => void
  onFind?: () => void
}

export function ItemModal({ initial, categories, onClose, onSave, onBulk, onFind }: Props) {
  const state = useItemDraft(initial, categories)
  const [busy, setBusy] = useState(false)
  const { draft } = state

  useScrollLock()

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!draft.name.trim() || isPlaceholderName(draft.name)) {
      state.setError('El artículo necesita un nombre real')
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
      <div className="modal__backdrop" aria-hidden="true" />
      <form className="modal__panel" onSubmit={submit}>
        <header className="modal__head">
          <h2 className="modal__title">{draft.id ? 'Editar artículo' : 'Nuevo artículo'}</h2>
          <button className="modal__close" type="button" onClick={onClose} aria-label="Cerrar">
            <X size={17} />
          </button>
        </header>
        <AutoFillField
          url={draft.url}
          autoFill={Boolean(draft.autoFill)}
          onUrl={(value) => state.set('url', value)}
          onResult={state.apply}
          onError={state.setError}
          onFind={onFind}
        />
        <PreviewOffers
          name={draft.name}
          productType={draft.productType}
          marketRef={draft.marketRef}
          url={draft.url}
          store={draft.store}
          specs={draft.specs}
          initial={state.previewOffers}
          onUse={(offer) => {
            state.set('price', offer.price)
            state.set('store', offer.store)
            if (offer.shipping != null) state.set('shipping', offer.shipping)
          }}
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
            <button className="btn modal__bulk" type="button" onClick={onBulk} disabled={busy}>Varios links</button>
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
