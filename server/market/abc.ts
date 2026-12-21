// server/market/abc.ts
import { decodeEntities } from '../../shared/text.js'
import { getHtml, toPrice } from './http.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import type { Offer, Searcher } from './types.js'

interface TileProduct { name?: string; id?: string; price?: string }

function tileProducts(html: string): Offer[] {
  const out: Offer[] = []
  const seen = new Set<string>()
  const re = /data-gtm-click="([^"]+)"/g
  let match: RegExpExecArray | null
  while ((match = re.exec(html)) && out.length < 24) {
    const start = match.index
    const next = html.indexOf('data-gtm-click="', start + 10)
    const block = html.slice(start, next > 0 ? Math.min(next, start + 14000) : start + 14000)
    let product: TileProduct | undefined
    try {
      const parsed = JSON.parse(decodeEntities(match[1])) as { ecommerce?: { click?: { products?: TileProduct[] } } }
      product = parsed.ecommerce?.click?.products?.[0]
    } catch {
      continue
    }
    if (!product?.name || !product.id || seen.has(product.id)) continue
    const href = /href="([^"]+\.html)"/.exec(block)?.[1]
    if (!href) continue
    const price = toPrice(/data-value="([\d.]+)"/.exec(block)?.[1] ?? product.price)
    if (!price) continue
    const normal = toPrice(/js-normal-price[\s\S]{0,300}?data-value="([\d.]+)"/.exec(block)?.[1])
    const normalPrice = normal && normal > price ? normal : null
    const priceKind = kindForDiscount(price, normalPrice)
    const image = /<img[^>]+data-src="([^"]+)"/.exec(block)?.[1] ?? /<img[^>]+src="([^"]+)"/.exec(block)?.[1]
    seen.add(product.id)
    out.push({
      store: 'ABC',
      title: decodeEntities(product.name),
      price,
      normalPrice,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: new URL(decodeEntities(href), 'https://www.abc.cl').toString(),
      image: image ? decodeEntities(image) : '',
      available: true,
      source: 'retail',
      seller: 'ABC',
      marketplace: false,
    })
  }
  return out
}

export const abc: Searcher = {
  name: 'ABC',
  async search(query) {
    return tileProducts(await getHtml(`https://www.abc.cl/Busqueda/?q=${encodeURIComponent(query.slice(0, 80))}`))
  },
}
