// server/market/easy.ts
import { getHtml, nextData, toPrice } from './http.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import type { Offer, Searcher } from './types.js'

interface EasyProduct {
  productName: string
  brand?: string
  linkText: string
  imageUrl?: string
  availableQuantity?: number
  isMarketplace?: boolean
  seller?: string
  sellerName?: string
  price?: { normalPrice?: number; offerPrice?: number; brandPrice?: number | null }
  prices?: { normalPrice?: number; offerPrice?: number; brandPrice?: number | null }
}

export const easy: Searcher = {
  name: 'Easy',
  async search(query) {
    const url = `https://www.easy.cl/search/${encodeURIComponent(query.slice(0, 80))}`
    const html = await getHtml(url)
    const list = nextData<{ props: { pageProps: { serverProductsResponse?: { productList?: EasyProduct[] } } } }>(html)
      ?.props.pageProps.serverProductsResponse?.productList ?? []
    return list.slice(0, 24).flatMap((product): Offer[] => {
      const amount = product.prices ?? product.price
      const price = toPrice(amount?.offerPrice) ?? toPrice(amount?.normalPrice)
      if (!price || !product.linkText) return []
      const normal = toPrice(amount?.normalPrice)
      const normalPrice = normal && normal > price ? normal : null
      const priceKind = kindForDiscount(price, normalPrice)
      return [{
        store: 'Easy',
        title: product.productName,
        brand: product.brand ?? '',
        price,
        normalPrice,
        priceKind,
        priceLabel: labelForKind(priceKind),
        url: `https://www.easy.cl/${product.linkText.replace(/^\//, '')}`,
        image: product.imageUrl ?? '',
        available: (product.availableQuantity ?? 1) > 0,
        source: 'retail',
        seller: product.sellerName || product.seller || 'Easy',
        marketplace: Boolean(product.isMarketplace),
      }]
    })
  },
}
