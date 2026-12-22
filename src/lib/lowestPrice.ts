// src/lib/lowestPrice.ts
import type { BestOffer, Item } from '../types'

export interface LowestPrice {
  price: number
  shipping: number | null
  total: number
  store: string
  url: string
  normalPrice: number | null
  priceKind: BestOffer['priceKind']
  priceLabel: string
  fromOffer: boolean
  saving: number
  ownPrice: number
  ownShipping: number | null
  ownTotal: number
}

export function shippingOf(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : null
}

export function totalOf(price: number, shipping?: number | null): number {
  return price + (shippingOf(shipping) ?? 0)
}

export function lowestPrice(item: Item): LowestPrice {
  const offer = item.bought ? null : item.bestOffer
  const ownShipping = shippingOf(item.shipping)
  const ownTotal = totalOf(item.price, ownShipping)
  const offerShipping = shippingOf(offer?.shipping)
  const offerTotal = offer ? totalOf(offer.price, offerShipping) : 0
  if (offer && offer.price > 0 && offerTotal < ownTotal) {
    return {
      price: offer.price,
      shipping: offerShipping,
      total: offerTotal,
      store: offer.store,
      url: offer.url,
      normalPrice: offer.normalPrice ?? null,
      priceKind: offer.priceKind,
      priceLabel: offer.priceLabel,
      fromOffer: true,
      saving: ownTotal - offerTotal,
      ownPrice: item.price,
      ownShipping,
      ownTotal,
    }
  }
  return {
    price: item.price,
    shipping: ownShipping,
    total: ownTotal,
    store: item.store,
    url: item.url,
    normalPrice: item.normalPrice ?? null,
    priceKind: item.priceKind,
    priceLabel: item.priceLabel,
    fromOffer: false,
    saving: 0,
    ownPrice: item.price,
    ownShipping,
    ownTotal,
  }
}

export function hasSaving(item: Item): boolean {
  const low = lowestPrice(item)
  return low.fromOffer && low.saving >= low.ownTotal * 0.03
}
