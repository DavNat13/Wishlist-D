// server/market/magento.ts
import type { ProductType } from '../types.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { getJson } from './http.js'
import { STORE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer, Searcher } from './types.js'

export const MAGENTO_STORES: Array<{ host: string; name: string; types: ProductType[] }> = [
  { host: 'sparta.cl', name: 'Sparta', types: ['shoes', 'clothing', 'accessory', 'smartwatch', 'other'] },
]

interface MagentoItem {
  name: string
  url_key: string
  url_suffix: string | null
  stock_status: string
  small_image: { url: string } | null
  price_range: { minimum_price: { final_price: { value: number }; regular_price: { value: number } } }
}

const QUERY = `query Search($q: String!) {
  products(search: $q, pageSize: 24) {
    items { name url_key url_suffix stock_status small_image { url }
      price_range { minimum_price { final_price { value } regular_price { value } } } }
  }
}`

async function searchStore(store: (typeof MAGENTO_STORES)[number], query: string): Promise<Offer[]> {
  const params = new URLSearchParams({ query: QUERY, variables: JSON.stringify({ q: query.slice(0, 80) }) })
  const data = await getJson<{ data?: { products?: { items?: MagentoItem[] } } }>(`https://${store.host}/graphql?${params}`)
  return (data.data?.products?.items ?? []).flatMap((item): Offer[] => {
    const price = Math.round(item.price_range.minimum_price.final_price.value)
    const regular = Math.round(item.price_range.minimum_price.regular_price.value)
    if (!price || !item.url_key) return []
    const priceKind = kindForDiscount(price, regular > price ? regular : null)
    return [{
      store: store.name,
      title: item.name,
      price,
      normalPrice: regular > price ? regular : null,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: `https://${store.host}/${item.url_key}${item.url_suffix ?? ''}`,
      image: item.small_image?.url ?? '',
      available: item.stock_status === 'IN_STOCK',
      source: 'retail',
      seller: store.name,
      marketplace: false,
    }]
  })
}

export const magento: Searcher = {
  name: 'Tiendas Magento',
  async search(query, type, report) {
    const stores = MAGENTO_STORES.filter((store) => store.types.includes(type))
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
