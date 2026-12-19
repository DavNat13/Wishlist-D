// server/routes/purchase.ts
import type { ItemInput } from './itemFields.js'
import type { Item } from '../types.js'

export function applyPurchase(previous: Item | null, next: ItemInput, now = new Date().toISOString()): ItemInput {
  if (!next.bought) return { ...next, boughtAt: null, paidPrice: null, savedAmount: 0 }
  const paid = next.paidPrice ?? previous?.paidPrice ?? next.price
  const boughtAt = previous?.bought ? previous.boughtAt ?? now : now
  const base = previous?.price ?? next.price
  const savedAmount = previous?.bought ? previous.savedAmount : Math.max(0, base - paid)
  return { ...next, paidPrice: paid, boughtAt, savedAmount }
}
