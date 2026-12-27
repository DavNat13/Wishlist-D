// src/lib/compareProducts.ts
import { schemaFor } from '../../shared/productTypes'
import { DEAL_LABEL, dealVerdict, hasEnoughHistory, lowLabel } from '../../shared/priceVerdict'
import { lowestPrice, totalOf } from './lowestPrice'
import type { Item } from '../types'

export const MAX_COMPARE = 4

export interface SpecCompareRow {
  label: string
  values: string[]
  differs: boolean
}

export interface PriceFact {
  own: number
  ownTotal: number
  best: number
  bestTotal: number
  bestStore: string
  bestUrl: string
  saving: number
  fromOffer: boolean
  shipping: number | null
  target: number | null
  targetHit: boolean
  deal: string
  lowTag: string
  median: number | null
  lowest: number | null
}

function clean(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function compareSpecRows(items: Item[]): SpecCompareRow[] {
  const labels: string[] = []
  const seen = new Set<string>()
  for (const item of items) {
    for (const raw of [...schemaFor(item.productType), ...item.specs.map((spec) => spec.label)]) {
      const label = raw.trim()
      const key = clean(label)
      if (!label || seen.has(key)) continue
      seen.add(key)
      labels.push(label)
    }
  }
  return labels.map((label) => {
    const values = items.map((item) => item.specs.find((spec) => clean(spec.label) === clean(label))?.value.trim() ?? '')
    const differs = new Set(values.map(clean)).size > 1
    return { label, values, differs }
  }).filter((row) => row.values.some(Boolean))
}

export function priceFacts(item: Item): PriceFact {
  const low = lowestPrice(item)
  const insight = hasEnoughHistory(item.priceInsight) ? item.priceInsight : null
  const normal = low.fromOffer ? (low.price < item.price * 0.97 ? low.normalPrice : null) : item.normalPrice
  const deal = item.bought ? 'unknown' : dealVerdict(low.price, normal ?? null, insight?.median ?? null)
  const target = item.targetPrice && !item.bought ? item.targetPrice : null
  return {
    own: item.price,
    ownTotal: totalOf(item.price, item.shipping),
    best: low.price,
    bestTotal: low.total,
    bestStore: low.store,
    bestUrl: low.url,
    saving: low.saving,
    fromOffer: low.fromOffer,
    shipping: low.shipping,
    target,
    targetHit: Boolean(target && low.price <= target),
    deal: DEAL_LABEL[deal],
    lowTag: item.bought ? '' : lowLabel(low.price, insight?.lowest),
    median: insight?.median ?? null,
    lowest: insight?.lowest ?? null,
  }
}
