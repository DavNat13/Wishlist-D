// server/routes/itemFields.ts
import { PRODUCT_TYPES } from '../../shared/productTypes.js'
import { isPlaceholderName } from '../../shared/text.js'
import type { Item, ProductType, Spec, SizeSystem } from '../types.js'

const SYSTEMS: SizeSystem[] = ['top', 'pants', 'shoe', 'accessory', 'none']
const MAX_PRICE = 999_999_999

function optionalPrice(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_PRICE) return null
  return Math.round(parsed)
}

export function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : fallback
}

export function safeUrl(value: unknown, allowUploads = false): string {
  const raw = text(value).trim().slice(0, 600)
  if (!raw) return ''
  if (allowUploads && /^\/uploads\/[\w.-]+$/.test(raw)) return raw
  try {
    const url = new URL(raw.startsWith('//') ? `https:${raw}` : raw)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

export function optionalShipping(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_PRICE) return null
  return Math.round(parsed)
}

export function cleanSpecs(value: unknown): Spec[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const specs: Spec[] = []
  for (const raw of value.slice(0, 30)) {
    const item = (raw ?? {}) as Partial<Spec>
    const label = text(item.label).trim().slice(0, 40)
    const entry = text(item.value).trim().slice(0, 120)
    const key = label.toLowerCase()
    if (!label || !entry || seen.has(key)) continue
    seen.add(key)
    specs.push({ label, value: entry })
  }
  return specs
}

export type ItemInput = Omit<Item,
  'id' | 'createdAt' | 'updatedAt' | 'checkedAt' | 'checkError' | 'normalPrice' | 'available' | 'bestOffer'
  | 'priceKind' | 'priceLabel' | 'priceStats' | 'checkWarning'>

export function buildItem(input: Record<string, unknown>): ItemInput {
  const system = SYSTEMS.includes(input.sizeSystem as SizeSystem) ? (input.sizeSystem as SizeSystem) : 'none'
  const productType = PRODUCT_TYPES.includes(input.productType as ProductType)
    ? (input.productType as ProductType)
    : 'other'
  const rawName = text(input.name).trim().slice(0, 120)
  return {
    name: isPlaceholderName(rawName) ? '' : rawName,
    price: num(input.price),
    shipping: optionalShipping(input.shipping),
    targetPrice: optionalPrice(input.targetPrice),
    paidPrice: optionalPrice(input.paidPrice),
    savedAmount: 0,
    quantity: Math.max(1, num(input.quantity, 1)),
    url: safeUrl(input.url),
    image: safeUrl(input.image, true),
    store: text(input.store).slice(0, 80),
    categoryId: text(input.categoryId, 'otros'),
    favorite: Boolean(input.favorite),
    bought: Boolean(input.bought),
    boughtAt: typeof input.boughtAt === 'string' ? input.boughtAt : null,
    targetDate: typeof input.targetDate === 'string' && input.targetDate ? input.targetDate : null,
    notes: text(input.notes).slice(0, 800),
    sizeSystem: system,
    size: text(input.size).slice(0, 20),
    productType,
    specs: cleanSpecs(input.specs),
    tracking: input.tracking === undefined ? true : Boolean(input.tracking),
    marketRef: /^solotodo:\d{1,10}$/.test(text(input.marketRef)) ? text(input.marketRef) : '',
  }
}
