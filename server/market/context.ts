// server/market/context.ts
import type { Spec } from '../types.js'
import { normalize } from '../../shared/text.js'

export interface ProductContext {
  brand?: string
  color?: string
  gender?: string
  url?: string
  store?: string
}

const BRAND_STORES = [
  'Under Armour', 'Doite', 'Lippi', 'Patagonia', 'Mountain Hardwear', 'Merrell',
  'Salomon', 'Brooks', 'Vans', 'Crocs', 'Puma', 'Everlast', 'Bamers', 'Ellus',
]

export function brandKey(value: string): string {
  return normalize(value).replace(/[^a-z0-9]/g, '')
}

function brandsInName(name: string): string {
  const key = brandKey(name)
  return BRAND_STORES.find((brand) => key.includes(brandKey(brand))) ?? ''
}

function brandFromStore(store: string, url: string): string {
  const storeKey = brandKey(store)
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\d?\./, '').split('.')[0]
    } catch {
      return ''
    }
  })()
  const hostKey = brandKey(host)
  return BRAND_STORES.find((brand) => {
    const key = brandKey(brand)
    return key === storeKey || key === hostKey
  }) ?? ''
}

function specOf(specs: Spec[], label: string): string {
  return specs.find((spec) => spec.label.toLowerCase() === label.toLowerCase())?.value.trim() ?? ''
}

export function contextFromParts(input: {
  name?: string
  url?: string
  store?: string
  brand?: string
  specs?: Spec[]
}): ProductContext {
  const specs = input.specs ?? []
  const name = input.name ?? ''
  const url = input.url ?? ''
  const store = input.store ?? ''
  const brand = input.brand || specOf(specs, 'Marca') || brandsInName(name) || brandFromStore(store, url)
  return {
    brand: brand || undefined,
    color: specOf(specs, 'Color') || undefined,
    gender: specOf(specs, 'Género') || specOf(specs, 'Genero') || undefined,
    url,
    store,
  }
}
