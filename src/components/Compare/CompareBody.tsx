// src/components/Compare/CompareBody.tsx
import { Fragment } from 'react'
import { typeLabel } from '../../../shared/productTypes'
import { priceBadge } from '../../../shared/priceLabels'
import { compareSpecRows, priceFacts } from '../../lib/compareProducts'
import type { PriceFact } from '../../lib/compareProducts'
import { money } from '../../lib/format'
import type { Category, Item } from '../../types'

interface Props {
  items: Item[]
  categories: Category[]
  onlyDiff: boolean
}

interface Row {
  label: string
  values: string[]
  differs: boolean
  best?: boolean[]
}

const norm = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

function makeRow(label: string, values: string[], best?: boolean[]): Row {
  return { label, values, differs: new Set(values.map(norm)).size > 1, best }
}

function condition(item: Item, fact: PriceFact): string {
  const badge = priceBadge(item.priceKind)
  const tags = [badge ? item.priceLabel || badge : '', fact.deal, fact.lowTag].filter(Boolean)
  return tags.length ? tags.join(' · ') : '—'
}

function priceRows(items: Item[], facts: PriceFact[]): Row[] {
  const moneyOr = (value: number | null) => (value == null ? '—' : money(value))
  const totals = facts.map((fact) => fact.bestTotal)
  const distinct = new Set(totals).size > 1
  const min = Math.min(...totals.filter((value) => value > 0))
  const best = distinct ? totals.map((value) => value > 0 && value === min) : []
  return [
    makeRow('Precio en tu tienda', items.map((item, index) => money(facts[index].own * item.quantity))),
    makeRow('Mejor precio con despacho', facts.map((fact, index) => (
      `${money(fact.bestTotal * items[index].quantity)} · ${fact.bestStore || items[index].store || 'Sin tienda'}`
    )), best),
    makeRow('Ahorro vs tu tienda', facts.map((fact, index) => (
      fact.saving > 0 ? money(fact.saving * items[index].quantity) : '—'
    ))),
    makeRow('Despacho', facts.map((fact) => (
      fact.shipping === 0 ? 'Gratis' : fact.shipping == null ? 'Sin dato' : money(fact.shipping)
    ))),
    makeRow('Precio objetivo', facts.map((fact) => (
      fact.target ? `${money(fact.target)}${fact.targetHit ? ' · En objetivo' : ''}` : '—'
    ))),
    makeRow('Condición del precio', items.map((item, index) => condition(item, facts[index]))),
    makeRow('Mediana 90 días', facts.map((fact) => moneyOr(fact.median))),
    makeRow('Mínimo histórico', facts.map((fact) => moneyOr(fact.lowest))),
  ]
}

export function CompareBody({ items, categories, onlyDiff }: Props) {
  const facts = items.map(priceFacts)
  const summary: Row[] = [
    makeRow('Tienda', items.map((item) => item.store || '—')),
    makeRow('Categoría', items.map((item) => categories.find((category) => category.id === item.categoryId)?.name ?? 'Sin categoría')),
    makeRow('Tipo', items.map((item) => typeLabel(item.productType))),
    makeRow('Estado', items.map((item) => (item.bought ? 'Comprado' : 'Pendiente'))),
  ]
  const specs: Row[] = compareSpecRows(items).map((row) => ({
    label: row.label,
    values: row.values.map((value) => value || '—'),
    differs: row.differs,
  }))
  const sections = [
    { title: 'Resumen', rows: summary },
    { title: 'Precio y compra', rows: priceRows(items, facts) },
    { title: 'Características y especificaciones', rows: specs },
  ].map((section) => ({
    title: section.title,
    rows: onlyDiff ? section.rows.filter((row) => row.differs) : section.rows,
  }))
  const count = sections.reduce((total, section) => total + section.rows.length, 0)

  return (
    <tbody className="compare__body">
      {count === 0 ? (
        <tr>
          <th scope="row">Sin diferencias</th>
          <td colSpan={items.length}>Los productos seleccionados tienen los mismos datos.</td>
        </tr>
      ) : null}
      {sections.map((section) => (section.rows.length ? (
        <Fragment key={section.title}>
          <tr className="compare__group">
            <th colSpan={items.length + 1} scope="colgroup">{section.title}</th>
          </tr>
          {section.rows.map((row) => (
            <tr key={section.title + row.label} className={row.differs ? 'is-diff' : ''}>
              <th scope="row">{row.label}</th>
              {row.values.map((value, index) => (
                <td
                  key={index}
                  className={[value === '—' ? 'is-empty' : '', row.best?.[index] ? 'is-best' : ''].filter(Boolean).join(' ')}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </Fragment>
      ) : null))}
    </tbody>
  )
}
