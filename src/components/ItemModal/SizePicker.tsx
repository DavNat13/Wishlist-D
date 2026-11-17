// src/components/ItemModal/SizePicker.tsx
import { SYSTEM_LABEL, shoeDetail, sizeOptions } from '../../lib/sizes'
import type { SizeSystem } from '../../types'

interface Props {
  system: SizeSystem
  size: string
  onChange: (size: string) => void
}

export function SizePicker({ system, size, onChange }: Props) {
  if (system === 'none' || system === 'accessory') {
    const label = system === 'accessory' ? 'Única' : 'Sin talla'
    return (
      <div className="field">
        <span className="field__label">Talla</span>
        <input className="input" value={label} readOnly disabled />
      </div>
    )
  }

  const options = sizeOptions(system)

  return (
    <div className="field">
      <label className="field__label" htmlFor="size">{SYSTEM_LABEL[system]}</label>
      <select id="size" className="select" value={size} onChange={(event) => onChange(event.target.value)}>
        <option value="">Elegir…</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      {system === 'shoe' && size ? <span className="field__hint mono">{shoeDetail(size)}</span> : null}
    </div>
  )
}
