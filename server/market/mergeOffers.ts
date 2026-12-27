// server/market/mergeOffers.ts
import type { Offer } from './types.js'

export interface ComparisonLike {
  offers: Offer[]
  scores: number[]
  marketRef: string
  failed: string[]
}

interface Entry {
  offer: Offer
  score: number
}

function sellerKey(offer: Offer): string {
  const store = offer.store.trim().toLowerCase()
  return offer.marketplace ? `${store}|${(offer.seller ?? '').trim().toLowerCase()}` : store
}

export function mergeComparisons(
  solo: ComparisonLike | null,
  web: ComparisonLike | null,
  failed: string[] = [],
): ComparisonLike {
  const best = new Map<string, Entry>()
  const add = (offer: Offer, score: number) => {
    const key = sellerKey(offer)
    const current = best.get(key)
    const cheaper = !current || offer.price < current.offer.price
    const tieSolo = Boolean(current && offer.price === current.offer.price && offer.source === 'solotodo' && current.offer.source !== 'solotodo')
    if (cheaper || tieSolo) best.set(key, { offer, score })
  }
  solo?.offers.forEach((offer, index) => add(offer, solo.scores[index] ?? 1))
  web?.offers.forEach((offer, index) => add(offer, web.scores[index] ?? 0))
  const entries = [...best.values()].sort((a, b) => a.offer.price - b.offer.price)
  return {
    offers: entries.map((entry) => entry.offer),
    scores: entries.map((entry) => entry.score),
    marketRef: solo?.marketRef || web?.marketRef || '',
    failed: [...new Set([...(solo?.failed ?? []), ...(web?.failed ?? []), ...failed])],
  }
}
