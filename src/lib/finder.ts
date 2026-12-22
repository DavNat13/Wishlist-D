// src/lib/finder.ts
import type { SearchOffer } from '../types'
import { totalOf } from './lowestPrice'

export type FinderSort = 'relevance' | 'price-asc' | 'price-desc'

export interface StoreCount {
  store: string
  count: number
}

export function finderStores(offers: SearchOffer[]): StoreCount[] {
  const counts = new Map<string, number>()
  for (const offer of offers) counts.set(offer.store, (counts.get(offer.store) ?? 0) + 1)
  return [...counts.entries()]
    .map(([store, count]) => ({ store, count }))
    .sort((a, b) => b.count - a.count || a.store.localeCompare(b.store, 'es'))
}

export function arrangeOffers(offers: SearchOffer[], store: string, sort: FinderSort): SearchOffer[] {
  const list = store === 'all' ? [...offers] : offers.filter((offer) => offer.store === store)
  if (sort === 'price-asc') return list.sort((a, b) => totalOf(a.price, a.shipping) - totalOf(b.price, b.shipping) || b.score - a.score)
  if (sort === 'price-desc') return list.sort((a, b) => totalOf(b.price, b.shipping) - totalOf(a.price, a.shipping) || b.score - a.score)
  return list
}

export function cheapestPrice(offers: SearchOffer[]): number {
  return offers.reduce((min, offer) => Math.min(min, totalOf(offer.price, offer.shipping)), Infinity)
}

export function discountPercent(offer: SearchOffer): number | null {
  if (!offer.normalPrice || offer.normalPrice <= offer.price) return null
  return Math.round((1 - offer.price / offer.normalPrice) * 100)
}
