// src/lib/deals.ts
import { dealVerdict, hasEnoughHistory, lowLabel } from '../../shared/priceVerdict'
import type { Item } from '../types'
import { hasSaving, lowestPrice } from './lowestPrice'

function normalOf(item: Item): number | null {
  const low = lowestPrice(item)
  if (!low.fromOffer) return item.normalPrice ?? null
  return low.price < item.price * 0.97 ? low.normalPrice : null
}

export function isRealDeal(item: Item): boolean {
  if (item.bought) return false
  const low = lowestPrice(item)
  if (hasSaving(item)) return true
  const insight = hasEnoughHistory(item.priceInsight) ? item.priceInsight : null
  if (dealVerdict(low.price, normalOf(item), insight?.median ?? null) === 'real') return true
  return lowLabel(low.price, insight?.lowest) !== ''
}

export function dealSaving(item: Item): number {
  const low = lowestPrice(item)
  if (low.fromOffer) return low.saving
  const normal = item.normalPrice ?? 0
  return normal > low.price ? normal - low.price : 0
}

export function dealItems(items: Item[]): Item[] {
  return items
    .filter(isRealDeal)
    .sort((a, b) => dealSaving(b) - dealSaving(a) || b.createdAt.localeCompare(a.createdAt))
}
