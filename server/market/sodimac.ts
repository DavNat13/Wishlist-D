// server/market/sodimac.ts
import { pickPrices } from './falabella.js'
import { getHtml, nextData } from './http.js'
import type { Offer, Searcher } from './types.js'

interface Price { type: string; price: string[]; crossed?: boolean }

interface Result {
  displayName: string
  brand?: string
  url: string
  mediaUrls?: string[]
  prices?: Price[]
  sellerId?: string
  sellerName?: string
}

export const sodimac: Searcher = {
  name: 'Sodimac',
  async search(query) {
    const url = `https://www.sodimac.cl/sodimac-cl/search?Ntt=${encodeURIComponent(query.slice(0, 100))}`
    const html = await getHtml(url)
    const results = nextData<{ props: { pageProps: { results?: Result[] } } }>(html)?.props.pageProps.results ?? []
    return results.slice(0, 20).flatMap((result): Offer[] => {
      const { price, normal, priceKind, priceLabel } = pickPrices(result.prices)
      if (!price || !result.url) return []
      return [{
        store: 'Sodimac',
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
        seller: result.sellerName || 'Sodimac',
        marketplace: Boolean(result.sellerId && !/^(SODIMAC|FALABELLA)/i.test(result.sellerId)),
      }]
    })
  },
}
