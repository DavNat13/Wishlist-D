// src/components/ItemDetail/SpecCompare.tsx
import { useState } from 'react'
import { Columns3 } from 'lucide-react'
import { compareSpecs } from '../../lib/specs'
import type { Item } from '../../types'
import './SpecCompare.css'

interface Props {
  item: Item
  items: Item[]
}

export function SpecCompare({ item, items }: Props) {
  const mine = new Set(item.specs.map((spec) => spec.label))
  const candidates = items
    .filter((other) => other.id !== item.id && other.specs.length > 0)
    .sort((a, b) => {
      const sameType = Number(b.productType === item.productType) - Number(a.productType === item.productType)
      const sharedA = a.specs.filter((spec) => mine.has(spec.label)).length
      const sharedB = b.specs.filter((spec) => mine.has(spec.label)).length
      return sameType || sharedB - sharedA || a.name.localeCompare(b.name)
    })
  const [otherId, setOtherId] = useState('')
  const other = candidates.find((entry) => entry.id === otherId) ?? candidates[0]
  if (!item.specs.length || !other) return null
  const rows = compareSpecs(item.specs, other.specs)
  if (!rows.length) return null
  return (
    <section className="detail__section compare" aria-label="Comparador de fichas técnicas">
      <h3 className="detail__label compare__title"><Columns3 size={14} /> Comparar ficha técnica</h3>
      <label className="compare__pick">
        <span>Comparar con</span>
        <select className="select" value={other.id} onChange={(event) => setOtherId(event.target.value)}>
          {candidates.map((entry) => (
            <option key={entry.id} value={entry.id}>{entry.name}</option>
          ))}
        </select>
      </label>
      <div className="compare__scroll">
        <table className="compare__table">
          <thead>
            <tr>
              <th scope="col">Dato</th>
              <th scope="col">{item.name}</th>
              <th scope="col">{other.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className={row.differs ? 'is-diff' : ''}>
                <th scope="row">{row.label}</th>
                <td>{row.a || '—'}</td>
                <td>{row.b || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
