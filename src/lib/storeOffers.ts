// src/lib/storeOffers.ts
import { totalOf } from './lowestPrice'
import type { OfferSummary, OfferView } from '../types'

export function previewOffer(offer: OfferSummary): OfferView {
  return {
    ...offer,
    image: '',
    source: 'comparador',
    score: 1,
    seenAt: new Date().toISOString(),
    previousPrice: null,
    minPrice90: null,
  }
}

export function mergeOffers(stored: OfferView[], found: OfferSummary[], limit = 20): OfferView[] {
  const map = new Map<string, OfferView>()
  for (const offer of stored) map.set(offer.url, offer)
  for (const offer of found) if (!map.has(offer.url)) map.set(offer.url, previewOffer(offer))
  return [...map.values()]
    .sort((a, b) => totalOf(a.price, a.shipping) - totalOf(b.price, b.shipping))
    .slice(0, limit)
}
