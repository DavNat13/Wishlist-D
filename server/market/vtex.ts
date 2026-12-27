// server/market/vtex.ts
import type { ProductType } from '../types.js'
import { getJson, toPrice } from './http.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { STORE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer, Searcher, SourceReport } from './types.js'

interface VtexSeller {
  sellerId?: string
  sellerName?: string
  sellerDefault?: boolean
  commertialOffer?: { Price?: number; ListPrice?: number; AvailableQuantity?: number; IsAvailable?: boolean }
}

interface VtexProduct {
  productName: string
  brand?: string
  link: string
  items?: Array<{ images?: Array<{ imageUrl?: string }>; sellers?: VtexSeller[] }>
}

interface VtexStore {
  host: string
  name: string
  ownerIds: string[]
  types?: ProductType[]
}

export const VTEX_STORES: VtexStore[] = [
  { host: 'www.construplaza.cl', name: 'Construplaza', ownerIds: ['1'], types: ['other', 'appliance', 'accessory'] },
  { host: 'www.asics.cl', name: 'Asics', ownerIds: ['1'], types: ['shoes', 'clothing', 'accessory'] },
]

function bestSeller(sellers: VtexSeller[] = []) {
  return sellers
    .map((seller) => ({ seller, offer: seller.commertialOffer, price: toPrice(seller.commertialOffer?.Price) }))
    .filter((entry): entry is { seller: VtexSeller; offer: NonNullable<VtexSeller['commertialOffer']>; price: number } =>
      Boolean(entry.price) && entry.offer?.IsAvailable !== false)
    .sort((a, b) => a.price - b.price || Number(Boolean(b.seller.sellerDefault)) - Number(Boolean(a.seller.sellerDefault)))[0]
}

async function searchStore(store: VtexStore, query: string): Promise<Offer[]> {
  const url = `https://${store.host}/api/catalog_system/pub/products/search?ft=${encodeURIComponent(query.slice(0, 80))}&_from=0&_to=19`
  const products = await getJson<VtexProduct[]>(url)
  if (!Array.isArray(products)) return []
  return products.slice(0, 20).flatMap((product): Offer[] => {
    const item = product.items?.[0]
    const chosen = bestSeller(item?.sellers)
    if (!chosen || !product.link) return []
    const list = toPrice(chosen.offer.ListPrice)
    const normalPrice = list && list > chosen.price ? list : null
    const priceKind = kindForDiscount(chosen.price, normalPrice)
    return [{
      store: store.name,
      title: product.productName,
      brand: product.brand ?? '',
      price: chosen.price,
      normalPrice,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: product.link,
      image: item?.images?.[0]?.imageUrl ?? '',
      available: chosen.offer.IsAvailable !== false,
      source: 'retail',
      seller: chosen.seller.sellerName || store.name,
      marketplace: !store.ownerIds.includes(String(chosen.seller.sellerId ?? '')),
    }]
  })
}

export const vtexStores: Searcher = {
  name: 'Tiendas VTEX',
  async search(query, type, report?: SourceReport) {
    const stores = VTEX_STORES.filter((store) => !store.types || store.types.includes(type))
    const results = await Promise.allSettled(stores.map(async (store) => {
      try {
        return await withTimeout(searchStore(store, query), STORE_TIMEOUT_MS, store.name)
      } catch (error) {
        report?.(store.name)
        throw error
      }
    }))
    return results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  },
}
