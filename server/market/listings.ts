// server/market/listings.ts
import { toPrice } from './http.js'
import type { PriceKind } from '../types.js'
import { kindForDiscount, labelForKind } from './priceKind.js'

export interface Listing {
  name: string
  url: string
  price: number
  normalPrice: number | null
  priceKind: PriceKind
  priceLabel: string
  image: string
  available: boolean
}

type Node = Record<string, unknown>

function balanced(text: string, start: number): string | null {
  let depth = 0
  let quoted = false
  for (let index = start; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (char === '\\') index += 1
      else if (char === '"') quoted = false
      continue
    }
    if (char === '"') quoted = true
    else if (char === '{') depth += 1
    else if (char === '}') {
      depth -= 1
      if (depth === 0) return text.slice(start, index + 1)
    }
  }
  return null
}

function itemListsIn(text: string): Node[] {
  const lists: Node[] = []
  let at = text.indexOf('"@type":"ItemList"')
  while (at >= 0 && lists.length < 5) {
    for (let start = text.lastIndexOf('{', at); start >= 0 && at - start < 4000; start = text.lastIndexOf('{', start - 1)) {
      try {
        const node = JSON.parse(balanced(text, start) ?? '') as Node
        if (node['@type'] === 'ItemList') {
          lists.push(node)
          break
        }
      } catch {
        continue
      }
    }
    at = text.indexOf('"@type":"ItemList"', at + 18)
  }
  return lists
}

function nextFlight(html: string): string {
  const parts: string[] = []
  for (const match of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
    try {
      parts.push(JSON.parse(match[1]) as string)
    } catch {
      continue
    }
  }
  return parts.join('')
}

function jsonLd(html: string): string {
  return [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1].replace(/\s*\n\s*/g, ' ')).join('\n')
}

function toListing(element: Node, base: string): Listing | null {
  const product = (element.item && typeof element.item === 'object' ? element.item : element) as Node
  const offers = (Array.isArray(product.offers) ? product.offers[0] : product.offers) as Node | undefined
  const price = toPrice(offers?.price ?? offers?.lowPrice)
  const name = String(product.name ?? element.name ?? '').trim()
  const rawUrl = String(product.url ?? offers?.url ?? product['@id'] ?? element.url ?? '')
  if (!price || !name || !rawUrl) return null
  const image = Array.isArray(product.image) ? String(product.image[0] ?? '') : String(product.image ?? '')
  const high = toPrice(offers?.highPrice)
  const priceKind = kindForDiscount(price, high && high > price ? high : null)
  return {
    name,
    url: new URL(rawUrl, base).toString(),
    price,
    normalPrice: high && high > price ? high : null,
    priceKind,
    priceLabel: labelForKind(priceKind),
    image,
    available: !String(offers?.availability ?? '').includes('OutOfStock'),
  }
}

export function listingsFrom(html: string, base: string): Listing[] {
  const lists = [...itemListsIn(jsonLd(html).replace(/"@type"\s*:\s*"/g, '"@type":"')), ...itemListsIn(nextFlight(html))]
  const seen = new Set<string>()
  const out: Listing[] = []
  for (const list of lists) {
    for (const element of (list.itemListElement as Node[] | undefined) ?? []) {
      const listing = toListing(element, base)
      if (!listing || seen.has(listing.url)) continue
      seen.add(listing.url)
      out.push(listing)
    }
  }
  return out
}
