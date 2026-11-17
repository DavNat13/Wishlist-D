// server/extractor/opengraph.ts
import { parsePrice } from './heuristics.js'
import type { Extracted } from './types.js'

function metaMap(html: string): Map<string, string> {
  const map = new Map<string, string>()
  const tags = html.match(/<meta\b[^>]*>/gi) ?? []
  for (const tag of tags) {
    const key = /(?:property|name)=["']([^"']+)["']/i.exec(tag)?.[1]
    const content = /content=["']([^"']*)["']/i.exec(tag)?.[1]
    if (key && content && !map.has(key.toLowerCase())) map.set(key.toLowerCase(), content)
  }
  return map
}

export function fromOpenGraph(html: string): Extracted {
  const meta = metaMap(html)
  const result: Extracted = {}
  const name = meta.get('og:title') ?? meta.get('twitter:title')
  const image = meta.get('og:image') ?? meta.get('og:image:secure_url') ?? meta.get('twitter:image')
  const price = meta.get('product:price:amount') ?? meta.get('og:price:amount')
  const currency = meta.get('product:price:currency') ?? meta.get('og:price:currency')
  if (name) result.name = name
  if (image) result.image = image
  if (price) {
    const parsed = parsePrice(price)
    if (parsed !== null) result.price = parsed
  }
  if (currency) result.currency = currency
  return result
}
