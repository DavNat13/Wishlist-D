// server/market/shopify.ts
import type { ProductType } from '../types.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { getJson, toPrice } from './http.js'
import { STORE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer, Searcher } from './types.js'

export const SHOPIFY_STORES: Array<{ host: string; name: string; types: ProductType[] }> = [
  { host: 'www.underarmour.cl', name: 'Under Armour', types: ['clothing', 'shoes', 'accessory'] },
  { host: 'www.doite.cl', name: 'Doite', types: ['clothing', 'shoes', 'accessory'] },
  { host: 'www.lippioutdoor.com', name: 'Lippi', types: ['clothing', 'shoes', 'accessory'] },
  { host: 'www.patagonia.cl', name: 'Patagonia', types: ['clothing', 'accessory'] },
  { host: 'www.mountainhardwear.cl', name: 'Mountain Hardwear', types: ['clothing', 'accessory'] },
  { host: 'www.merrell.cl', name: 'Merrell', types: ['shoes', 'clothing'] },
  { host: 'www.salomon.cl', name: 'Salomon', types: ['shoes', 'clothing'] },
  { host: 'www.bsoul.com', name: "B'Soul", types: ['shoes', 'clothing', 'accessory'] },
  { host: 'www.vans.cl', name: 'Vans', types: ['shoes', 'clothing', 'accessory'] },
  { host: 'www.crocs.cl', name: 'Crocs', types: ['shoes'] },
  { host: 'www.everlast.cl', name: 'Everlast', types: ['clothing', 'accessory'] },
  { host: 'www.bamers.cl', name: 'Bamers', types: ['shoes', 'clothing'] },
  { host: 'www.ellus.cl', name: 'Ellus', types: ['clothing'] },
  { host: 'www.silkperfumes.cl', name: 'Silk Perfumes', types: ['accessory'] },
  { host: 'www.columbiachile.cl', name: 'Columbia', types: ['clothing', 'shoes', 'accessory'] },
  { host: 'www.rockford.cl', name: 'Rockford', types: ['clothing', 'shoes', 'accessory'] },
  { host: 'www.hushpuppies.cl', name: 'Hush Puppies', types: ['shoes', 'accessory'] },
  { host: 'www.havaianas.cl', name: 'Havaianas', types: ['shoes', 'accessory'] },
  { host: 'www.dockers.cl', name: 'Dockers', types: ['clothing', 'shoes', 'accessory'] },
]

interface ShopifyProduct {
  title: string
  vendor: string
  price: number
  compare_at_price: number | null
  available: boolean
  featured_image: string | null
  description: string
}

interface Suggestion {
  title: string
  url: string
  vendor?: string
  price: string
  compare_at_price_max?: string
  image?: string
  available?: boolean
}

export function shopifyHandle(url: string): string | null {
  return /\/products\/([^/?#]+)/.exec(new URL(url).pathname)?.[1] ?? null
}

export async function readShopify(url: string) {
  const handle = shopifyHandle(url)
  if (!handle) return null
  const origin = new URL(url).origin
  const product = await getJson<ShopifyProduct>(`${origin}/products/${handle}.js`)
  const price = product.price ? Math.round(product.price / 100) : null
  const compare = product.compare_at_price ? Math.round(product.compare_at_price / 100) : null
  const image = product.featured_image ?? ''
  const normalPrice = compare && price && compare > price ? compare : null
  const priceKind = kindForDiscount(price, normalPrice)
  return {
    name: product.title,
    brand: product.vendor ?? '',
    price,
    normalPrice,
    priceKind,
    priceLabel: labelForKind(priceKind),
    image: image.startsWith('//') ? `https:${image}` : image,
    available: product.available,
    specs: [],
  }
}

async function searchStore(store: (typeof SHOPIFY_STORES)[number], query: string): Promise<Offer[]> {
  const url = `https://${store.host}/search/suggest.json?q=${encodeURIComponent(query.slice(0, 80))}&resources[type]=product&resources[limit]=6`
  const data = await getJson<{ resources?: { results?: { products?: Suggestion[] } } }>(url)
  return (data.resources?.results?.products ?? []).flatMap((hit): Offer[] => {
    const price = toPrice(hit.price)
    if (!price) return []
    const normal = toPrice(hit.compare_at_price_max ?? '')
    const priceKind = kindForDiscount(price, normal && normal > price ? normal : null)
    return [{
      store: store.name,
      title: hit.title,
      brand: hit.vendor || store.name,
      price,
      normalPrice: normal && normal > price ? normal : null,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: new URL(hit.url, `https://${store.host}`).toString().replace(/\?.*$/, ''),
      image: hit.image ?? '',
      available: hit.available !== false,
      source: 'shopify',
      seller: store.name,
      marketplace: false,
    }]
  })
}

export const shopify: Searcher = {
  name: 'Tiendas Shopify',
  async search(query, type, report) {
    const stores = SHOPIFY_STORES.filter((store) => store.types.includes(type))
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
