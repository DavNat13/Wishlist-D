// src/components/ItemModal/SpecFields.tsx
import { Plus, Trash2 } from 'lucide-react'
import { schemaFor } from '../../../shared/productTypes'
import { specValue, withSpec } from '../../lib/specs'
import type { ProductType, SizeSystem, Spec } from '../../types'
import { SizePicker } from './SizePicker'

interface Props {
  type: ProductType
  specs: Spec[]
  sizeSystem: SizeSystem
  size: string
  onSpecs: (specs: Spec[]) => void
  onSize: (size: string) => void
}

export function SpecFields({ type, specs, sizeSystem, size, onSpecs, onSize }: Props) {
  const fields = schemaFor(type)
  const custom = specs.map((spec, index) => ({ spec, index })).filter(({ spec }) => !fields.includes(spec.label))

  function updateAt(index: number, patch: Partial<Spec>) {
    onSpecs(specs.map((spec, current) => (current === index ? { ...spec, ...patch } : spec)))
  }

  return (
    <div className="field field--wide">
      <span className="field__label">Especificaciones</span>
      {fields.length ? (
        <div className="specs">
          {fields.map((label) => (
            <label className="spec" key={label}>
              <span className="spec__label">{label}</span>
              <input
                className="input"
                value={specValue(specs, label)}
                onChange={(event) => onSpecs(withSpec(specs, label, event.target.value))}
              />
            </label>
          ))}
        </div>
      ) : null}
      {custom.length ? (
        <div className="specs specs--custom">
          {custom.map(({ spec, index }) => (
            <div className="spec spec--row" key={`custom-${index}`}>
              <input
                className="input spec__key"
                value={spec.label}
                onChange={(event) => {
                  const label = event.target.value
                  updateAt(index, { label })
                }}
                placeholder="Campo"
              />
              <input
                className="input"
                value={spec.value}
                onChange={(event) => updateAt(index, { value: event.target.value })}
                placeholder="Valor"
              />
              <button
                type="button"
                className="spec__remove"
                onClick={() => onSpecs(specs.filter((_, current) => current !== index))}
                aria-label="Quitar campo"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <div className="specs__foot">
        <button type="button" className="btn btn--sm" onClick={() => onSpecs([...specs, { label: '', value: '' }])}>
          <Plus size={15} /> Añadir campo
        </button>
        {sizeSystem !== 'none' ? (
          <div className="specs__size">
            <SizePicker system={sizeSystem} size={size} onChange={onSize} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
