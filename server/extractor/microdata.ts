// server/extractor/microdata.ts
import { parsePrice } from './heuristics.js'
import type { Extracted } from './types.js'

function attr(html: string, prop: string): string | undefined {
  const pattern = new RegExp(`itemprop=["']${prop}["'][^>]*content=["']([^"']+)["']`, 'i')
  return pattern.exec(html)?.[1]
}

function text(html: string, prop: string): string | undefined {
  const pattern = new RegExp(`itemprop=["']${prop}["'][^>]*>([^<]{1,200})<`, 'i')
  return pattern.exec(html)?.[1]?.trim()
}

export function fromMicrodata(html: string): Extracted {
  const result: Extracted = {}
  const name = text(html, 'name')
  const image = attr(html, 'image')
  const price = parsePrice(attr(html, 'price') ?? '')
  if (name) result.name = name
  if (image) result.image = image
  if (price !== null) result.price = price
  return result
}
