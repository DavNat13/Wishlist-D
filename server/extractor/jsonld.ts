// server/extractor/jsonld.ts
import { parsePrice } from './heuristics.js'
import type { Extracted } from './types.js'

type Node = Record<string, unknown>

function flatten(value: unknown, out: Node[] = []): Node[] {
  if (Array.isArray(value)) {
    for (const entry of value) flatten(entry, out)
  } else if (value && typeof value === 'object') {
    const node = value as Node
    out.push(node)
    if (node['@graph']) flatten(node['@graph'], out)
  }
  return out
}

function isProduct(node: Node): boolean {
  const type = node['@type']
  const types = Array.isArray(type) ? type : [type]
  return types.some((entry) => entry === 'Product' || entry === 'ProductGroup' || entry === 'IndividualProduct')
}

function firstImage(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return firstImage(value[0])
  if (value && typeof value === 'object') {
    const url = (value as Node).url
    return typeof url === 'string' ? url : undefined
  }
  return undefined
}

function firstOffer(node: Node): Node | undefined {
  const value = node.offers
  if (Array.isArray(value)) return value[0] as Node | undefined
  if (value && typeof value === 'object') return value as Node
  return undefined
}

function shippingOf(offer: Node): number | undefined {
  const value = offer.shippingDetails
  const list = Array.isArray(value) ? value : value ? [value] : []
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue
    const details = entry as Node
    const rate = details.shippingRate ?? details.rateValue ?? details
    const raw = rate && typeof rate === 'object' ? (rate as Node).value : rate
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.round(raw)
    if (typeof raw === 'string') {
      const parsed = parsePrice(raw)
      if (parsed !== null) return parsed
      if (/^\s*0([.,]0+)?\s*$/.test(raw)) return 0
    }
  }
  return undefined
}

function text(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  return undefined
}

function addSpecs(node: Node, specs: Record<string, string>): void {
  const properties = node.additionalProperty
  const list = Array.isArray(properties) ? properties : properties ? [properties] : []
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Node
    const label = text(item.name) ?? text(item.propertyID)
    const value = text(item.value) ?? text(item.description)
    if (label && value && !specs[label]) specs[label] = value
  }
  const direct: Array<[string, unknown]> = [
    ['Marca', node.brand],
    ['Modelo', node.model],
    ['Color', node.color],
    ['Material', node.material],
  ]
  for (const [label, value] of direct) {
    const parsed = text(value)
    if (parsed && !specs[label]) specs[label] = parsed
  }
}

export function fromJsonLd(html: string): Extracted {
  const result: Extracted = {}
  const pattern = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let match: RegExpExecArray | null
  while ((match = pattern.exec(html)) !== null) {
    try {
      const nodes = flatten(JSON.parse(match[1].trim()))
      const product = nodes.find(isProduct)
      if (!product) continue
      if (typeof product.name === 'string') result.name = product.name.trim()
      const image = firstImage(product.image)
      if (image) result.image = image
      const brand = product.brand
      if (typeof brand === 'string') result.brand = brand
      else if (brand && typeof brand === 'object') {
        const name = (brand as Node).name
        if (typeof name === 'string') result.brand = name
      }
      const specs: Record<string, string> = {}
      addSpecs(product, specs)
      if (result.brand && !specs.Marca) specs.Marca = result.brand
      if (Object.keys(specs).length) result.specs = specs
      const offer = firstOffer(product)
      if (offer) {
        const price = parsePrice(String(offer.price ?? offer.lowPrice ?? offer.highPrice ?? ''))
        if (price !== null) result.price = price
        if (typeof offer.priceCurrency === 'string') result.currency = offer.priceCurrency
        const shipping = shippingOf(offer)
        if (shipping !== undefined) result.shipping = shipping
      }
      if (result.name) break
    } catch {
      continue
    }
  }
  return result
}
