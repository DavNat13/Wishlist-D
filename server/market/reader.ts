// server/market/reader.ts
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct.js'
import { decodeEntities, isPlaceholderName } from '../../shared/text.js'
import { extractPreview } from '../extractor/index.js'
import { resolveLink } from '../extractor/link.js'
import { buildSpecs } from '../extractor/specMerge.js'
import type { PreviewResult, PriceKind, Spec } from '../types.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { contextFromParts } from './context.js'
import { isFalabella, readFalabella } from './falabella.js'
import { readShopify, shopifyHandle } from './shopify.js'
import { findProduct, offersFor, supports } from './solotodo.js'

interface Direct {
  name: string
  brand: string
  price: number | null
  normalPrice: number | null
  priceKind: PriceKind
  priceLabel: string
  image: string
  available: boolean | null
  specs: Spec[]
}

export interface ReadResult extends PreviewResult {
  priceKind: PriceKind
  priceLabel: string
  normalPrice: number | null
  available: boolean | null
  brand: string
  marketRef: string
}

async function direct(url: string): Promise<Direct | null> {
  try {
    if (isFalabella(url)) return await readFalabella(url)
    if (shopifyHandle(url)) return await readShopify(url)
  } catch {
    return null
  }
  return null
}

function sameHost(a: string, b: string): boolean {
  const host = (value: string) => new URL(value).hostname.replace(/^www\d?\./, '')
  try {
    return host(a) === host(b)
  } catch {
    return false
  }
}

export async function readProduct(url: string, hint = ''): Promise<ReadResult> {
  const link = resolveLink(url)
  const [specific, generic] = await Promise.all([direct(link.url), extractPreview(link.url)])
  const decoded = decodeEntities(specific?.name || generic.name || hint).replace(/\s+/g, ' ').trim()
  const name = isPlaceholderName(decoded) ? '' : decoded
  const productType = classifyProduct(`${name} ${link.url}`) !== 'other' ? classifyProduct(`${name} ${link.url}`) : generic.productType
  const rawSpecs: Record<string, string> = Object.fromEntries((specific?.specs ?? []).map((spec) => [spec.label, spec.value]))
  if (specific?.brand) rawSpecs.Marca ??= specific.brand
  const specs = buildSpecs(productType, [rawSpecs, Object.fromEntries(generic.specs.map((spec) => [spec.label, spec.value]))])
  const normal = 'normalPrice' in generic && typeof generic.normalPrice === 'number' ? generic.normalPrice : null
  const priceKind = specific?.price != null ? specific.priceKind : kindForDiscount(generic.price, normal)
  const result: ReadResult = {
    ...generic,
    name: name.slice(0, 120),
    store: generic.store || link.store,
    price: specific?.price ?? generic.price,
    normalPrice: specific?.price != null ? specific.normalPrice : normal,
    priceKind,
    priceLabel: specific?.price != null ? specific.priceLabel : labelForKind(priceKind),
    image: specific?.image || generic.image,
    available: specific?.available ?? null,
    brand: specific?.brand ?? '',
    productType,
    sizeSystem: sizeSystemFor(productType, name),
    specs,
    source: specific ? 'tienda' : generic.source,
    partial: !specific && generic.partial,
    needsName: !name,
    currency: specific ? 'CLP' : generic.currency,
    marketRef: '',
  }
  if (name && supports(productType)) await linkSoloTodo(result, url, link.url)
  return result
}

async function linkSoloTodo(result: ReadResult, url: string, target: string): Promise<void> {
  try {
    const context = contextFromParts({ name: result.name, url, store: result.store, brand: result.brand, specs: result.specs })
    const product = await findProduct(result.name, result.productType, context)
    if (!product) return
    result.marketRef = `solotodo:${product.id}`
    if (!result.image) result.image = product.image
    const solo = product.specs ?? []
    if (solo.length) {
      result.specs = buildSpecs(result.productType, [
        Object.fromEntries(result.specs.map((spec) => [spec.label, spec.value])),
        Object.fromEntries(solo.map((spec) => [spec.label, spec.value])),
      ])
    }
    if (!result.brand) result.brand = product.brand ?? result.specs.find((spec) => spec.label === 'Marca')?.value ?? ''
    if (result.price) return
    const own = (await offersFor(product.id)).find((offer) => sameHost(offer.url, target) || sameHost(offer.url, url))
    if (own) {
      result.price = own.price
      result.normalPrice = own.normalPrice
      result.priceKind = kindForDiscount(own.price, own.normalPrice)
      result.priceLabel = labelForKind(result.priceKind)
      result.available = true
      result.partial = false
    }
  } catch {
    return
  }
}
