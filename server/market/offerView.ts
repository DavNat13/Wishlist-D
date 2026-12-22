// server/market/offerView.ts
import type { OfferSummary } from '../../shared/types.js'
import type { Offer } from './types.js'

export function toOfferSummary(offer: Offer): OfferSummary {
  return {
    store: offer.store,
    title: offer.title,
    price: offer.price,
    normalPrice: offer.normalPrice,
    shipping: offer.shipping ?? null,
    priceKind: offer.priceKind ?? 'unknown',
    priceLabel: offer.priceLabel ?? '',
    url: offer.url,
    seller: offer.seller ?? offer.store,
    marketplace: Boolean(offer.marketplace),
  }
}
