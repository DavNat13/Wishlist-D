// src/components/ItemModal/DetailsFields.tsx
import { PRODUCT_TYPES, PRODUCT_LABELS } from '../../../shared/productTypes'
import type { NewCategory } from '../../lib/api'
import type { Category, ProductType } from '../../types'
import { CategorySelect } from './CategorySelect'
import type { Draft } from './draft'

interface Props {
  draft: Draft
  categories: Category[]
  pendingCategory: NewCategory | null
  set: <K extends keyof Draft>(key: K, value: Draft[K]) => void
  onType: (type: ProductType) => void
  onCategory: (id: string) => void
  onCreateCategory: (category: NewCategory) => void
}

export function DetailsFields({
  draft,
  categories,
  pendingCategory,
  set,
  onType,
  onCategory,
  onCreateCategory,
}: Props) {
  return (
    <div className="fields">
      <label className="field">
        <span className="field__label">Nombre</span>
        <input
          className="input"
          value={draft.name}
          onChange={(event) => set('name', event.target.value)}
          placeholder="Zapatillas, celular, notebook…"
        />
      </label>
      <label className="field">
        <span className="field__label">Precio (CLP)</span>
        <input
          className="input mono"
          type="number"
          min="0"
          step="10"
          value={draft.price}
          onChange={(event) => set('price', Number(event.target.value))}
        />
      </label>
      <label className="field">
        <span className="field__label">Despacho (CLP)</span>
        <input
          className="input mono"
          type="number"
          min="0"
          step="10"
          value={draft.shipping ?? ''}
          onChange={(event) => set('shipping', event.target.value === '' ? null : Number(event.target.value))}
          placeholder="Sin dato"
        />
      </label>
      <label className="field">
        <span className="field__label">Precio objetivo (CLP)</span>
        <input
          className="input mono"
          type="number"
          min="0"
          step="10"
          value={draft.targetPrice}
          onChange={(event) => set('targetPrice', Number(event.target.value))}
          placeholder="Sin objetivo"
        />
      </label>
      <label className="field">
        <span className="field__label">Cantidad</span>
        <input
          className="input mono"
          type="number"
          min="1"
          max="99"
          value={draft.quantity}
          onChange={(event) => set('quantity', Number(event.target.value))}
        />
      </label>
      <label className="field">
        <span className="field__label">Tienda</span>
        <input className="input" value={draft.store} onChange={(event) => set('store', event.target.value)} />
      </label>
      <label className="field">
        <span className="field__label">Tipo de producto</span>
        <select className="select" value={draft.productType} onChange={(event) => onType(event.target.value as ProductType)}>
          {PRODUCT_TYPES.map((type) => (
            <option key={type} value={type}>{PRODUCT_LABELS[type]}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field__label">Fecha objetivo</span>
        <input
          className="input"
          type="date"
          value={draft.targetDate}
          onChange={(event) => set('targetDate', event.target.value)}
        />
      </label>
      <CategorySelect
        categories={categories}
        value={draft.categoryId}
        pending={pendingCategory}
        onSelect={onCategory}
        onCreate={onCreateCategory}
      />
      <label className="field field--wide">
        <span className="field__label">Notas</span>
        <textarea
          className="textarea"
          value={draft.notes}
          onChange={(event) => set('notes', event.target.value)}
          placeholder="Color, por qué lo quieres, dónde lo viste…"
        />
      </label>
    </div>
  )
}
