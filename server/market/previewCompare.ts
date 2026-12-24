// server/market/previewCompare.ts
import type { PreviewCompare, ProductType } from '../types.js'
import { compare, hostOf } from './compare.js'
import type { ProductContext } from './context.js'
import { contextFromParts } from './context.js'
import type { ReadResult } from './reader.js'
import { toOfferSummary } from './offerView.js'
import { kindForDiscount, labelForKind } from './priceKind.js'

export async function compareOffers(name: string, type: ProductType, marketRef = '', context?: ProductContext): Promise<PreviewCompare> {
  const result = await compare(name, type, marketRef, context)
  return {
    offers: result.offers.filter((offer) => offer.available).map(toOfferSummary),
    failed: result.failed,
    marketRef: result.marketRef,
  }
}

function plain(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
}

function siteName(name: string, store: string): boolean {
  const n = plain(name)
  const s = plain(store)
  if (!n) return true
  if (!s) return false
  return n === s || n === `${s}com` || n === `${s}cl` || n === `${s}chile` || n === `${s}online`
}

export async function applyReferential(result: ReadResult, url: string): Promise<void> {
  if (siteName(result.name, result.store)) return
  const context = contextFromParts({
    name: result.name,
    url,
    store: result.store,
    brand: result.brand,
    specs: result.specs,
  })
  const found = await compareOffers(result.name, result.productType, result.marketRef, context)
  result.failed = found.failed
  if (!found.offers.length) return
  const best = found.offers.find((offer) => hostOf(offer.url) === hostOf(url)) ?? found.offers[0]
  result.price = best.price
  result.normalPrice = best.normalPrice
  result.shipping = best.shipping ?? result.shipping ?? null
  result.priceKind = best.priceKind === 'unknown' ? kindForDiscount(best.price, best.normalPrice) : best.priceKind
  result.priceLabel = best.priceLabel || labelForKind(result.priceKind)
  result.available = true
  result.store = result.store || best.store
  result.marketRef = result.marketRef || found.marketRef
  result.priceReferential = true
  result.referentialStore = best.store
  result.partial = false
  result.offers = found.offers
}
