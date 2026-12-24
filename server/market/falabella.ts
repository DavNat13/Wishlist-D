// server/market/falabella.ts
import type { PriceKind, Spec } from '../types.js'
import { labelForKind } from './priceKind.js'
import { getHtml, nextData, toPrice } from './http.js'
import type { Offer, Searcher } from './types.js'

interface Price { type: string; price: string[]; crossed?: boolean }
interface Variant { prices?: Price[]; medias?: Array<{ url: string }>; isPurchaseable?: boolean }
interface ProductData {
  name: string
  brandName?: string
  variants?: Variant[]
  attributes?: { specifications?: Array<{ name: string; value: string }> }
}
interface Result {
  displayName: string
  brand?: string
  url: string
  mediaUrls?: string[]
  prices?: Price[]
  sellerId?: string
  sellerName?: string
}

const CARD_TYPE = /cmr|tarjeta|card|banco|credito|credit/i

export function pickPrices(prices: Price[] = []) {
  const valid = prices.map((entry) => ({ type: entry.type, amount: toPrice(entry.price?.[0]) }))
    .filter((entry): entry is { type: string; amount: number } => entry.amount !== null)
    .sort((a, b) => a.amount - b.amount)
  const chosen = valid[0]
  if (!chosen) return { price: null, normal: null, priceKind: 'unknown' as PriceKind, priceLabel: '' }
  const normal = valid.find((entry) => entry.type === 'normalPrice')?.amount ?? null
  const priceKind: PriceKind = CARD_TYPE.test(chosen.type) ? 'card'
    : (normal && normal > chosen.amount) || !/^normalPrice$/i.test(chosen.type) ? 'offer' : 'normal'
  return {
    price: chosen.amount,
    normal: normal && normal > chosen.amount ? normal : null,
    priceKind,
    priceLabel: labelForKind(priceKind, /cmr/i.test(chosen.type) ? 'CMR' : ''),
  }
}

export function isFalabella(url: string): boolean {
  return /(^|\.)(falabella|sodimac|tottus)\.com$/.test(new URL(url).hostname) || /(^|\.)(sodimac|tottus)\.cl$/.test(new URL(url).hostname)
}

export async function readFalabella(url: string) {
  const data = nextData<{ props: { pageProps: { productData?: ProductData } } }>(await getHtml(url))
  const product = data?.props.pageProps.productData
  if (!product) return null
  const variant = product.variants?.[0]
  const { price, normal, priceKind, priceLabel } = pickPrices(variant?.prices)
  const specs: Spec[] = (product.attributes?.specifications ?? [])
    .filter((entry) => entry.name && entry.value)
    .map((entry) => ({ label: entry.name.slice(0, 40), value: entry.value.slice(0, 120) }))
  return {
    name: product.name,
    brand: product.brandName ?? '',
    price,
    normalPrice: normal,
    priceKind,
    priceLabel,
    image: variant?.medias?.[0]?.url ?? '',
    available: variant?.isPurchaseable ?? null,
    specs,
  }
}

export const falabella: Searcher = {
  name: 'Falabella',
  async search(query) {
    const html = await getHtml(`https://www.falabella.com/falabella-cl/search?Ntt=${encodeURIComponent(query.slice(0, 100))}`)
    const results = nextData<{ props: { pageProps: { results?: Result[] } } }>(html)?.props.pageProps.results ?? []
    return results.slice(0, 20).flatMap((result): Offer[] => {
      const { price, normal, priceKind, priceLabel } = pickPrices(result.prices)
      if (!price || !result.url) return []
      return [{
        store: 'Falabella',
        title: [result.brand, result.displayName].filter(Boolean).join(' '),
        brand: result.brand ?? '',
        price,
        normalPrice: normal,
        priceKind,
        priceLabel,
        url: result.url,
        image: result.mediaUrls?.[0] ?? '',
        available: true,
        source: 'falabella',
        seller: result.sellerName || 'Falabella',
        marketplace: Boolean(result.sellerId && !/^FALABELLA/i.test(result.sellerId)),
      }]
    })
  },
}
