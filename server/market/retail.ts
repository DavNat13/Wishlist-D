// server/market/retail.ts
import { getHtml } from './http.js'
import { listingsFrom } from './listings.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { STORE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer, Searcher } from './types.js'

interface RetailStore {
  name: string
  search: (query: string) => string
  marketplace?: (url: string) => boolean
}

export const RETAIL_STORES: RetailStore[] = [
  {
    name: 'Paris',
    search: (query) => `https://www.paris.cl/search/?q=${encodeURIComponent(query)}`,
    marketplace: (url) => /-MK[A-Z0-9]{6,}\.html/i.test(url),
  },
  {
    name: 'Hites',
    search: (query) => `https://www.hites.com/busqueda?q=${encodeURIComponent(query)}`,
  },
  {
    name: 'Jumbo',
    search: (query) => `https://www.jumbo.cl/busqueda?ft=${encodeURIComponent(query)}`,
  },
  {
    name: 'Santa Isabel',
    search: (query) => `https://www.santaisabel.cl/busqueda?ft=${encodeURIComponent(query)}`,
  },
]

async function searchStore(store: RetailStore, query: string): Promise<Offer[]> {
  const url = store.search(query.slice(0, 80))
  const listings = listingsFrom(await getHtml(url), url)
  return listings.slice(0, 24).map((listing) => {
    const marketplace = store.marketplace?.(listing.url) ?? false
    const priceKind = kindForDiscount(listing.price, listing.normalPrice ?? null)
    return {
      store: store.name,
      title: listing.name,
      price: listing.price,
      normalPrice: listing.normalPrice,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: listing.url,
      image: listing.image,
      available: listing.available,
      source: 'retail',
      seller: marketplace ? 'Vendedor externo' : store.name,
      marketplace,
    }
  })
}

export const retail: Searcher = {
  name: 'Multitiendas',
  async search(query, _type, report) {
    const results = await Promise.allSettled(RETAIL_STORES.map(async (store) => {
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
