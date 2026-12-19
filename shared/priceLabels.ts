// shared/priceLabels.ts
import type { PriceKind } from './types'

export function priceBadge(kind: PriceKind): string {
  return kind === 'card' ? 'Con tarjeta' : kind === 'offer' ? 'Precio oferta' : ''
}
