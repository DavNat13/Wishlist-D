// src/lib/lowestPrice.ts
import type { BestOffer, Item } from '../types'

export interface LowestPrice {
  price: number
  store: string
  url: string
  normalPrice: number | null
  priceKind: BestOffer['priceKind']
  priceLabel: string
  fromOffer: boolean
  saving: number
  ownPrice: number
}

export function lowestPrice(item: Item): LowestPrice {
  const offer = item.bought ? null : item.bestOffer
  if (offer && offer.price > 0 && offer.price < item.price) {
    return {
      price: offer.price,
      store: offer.store,
      url: offer.url,
      normalPrice: offer.normalPrice ?? null,
      priceKind: offer.priceKind,
      priceLabel: offer.priceLabel,
      fromOffer: true,
      saving: item.price - offer.price,
      ownPrice: item.price,
    }
  }
  return {
    price: item.price,
    store: item.store,
    url: item.url,
    normalPrice: item.normalPrice ?? null,
    priceKind: item.priceKind,
    priceLabel: item.priceLabel,
    fromOffer: false,
    saving: 0,
    ownPrice: item.price,
  }
}

export function hasSaving(item: Item): boolean {
  const low = lowestPrice(item)
  return low.fromOffer && low.saving >= item.price * 0.03
}
