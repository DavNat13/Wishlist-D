// server/market/priceKind.ts
import type { PriceKind } from '../types.js'

export function kindForDiscount(price: number | null, normalPrice: number | null): PriceKind {
  if (!price) return 'unknown'
  if (normalPrice && normalPrice > price) return 'offer'
  if (normalPrice && normalPrice === price) return 'normal'
  return 'unknown'
}

export function labelForKind(kind: PriceKind, detail = ''): string {
  const clean = detail.normalize('NFD').replace(/[^a-zA-Z0-9 .-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)
  if (kind === 'card') return clean ? `Con tarjeta ${clean}`.slice(0, 40) : 'Con tarjeta'
  if (kind === 'offer') return 'Precio oferta'
  if (kind === 'normal') return 'Precio normal'
  return ''
}
