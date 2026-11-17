// shared/categories.ts
import type { ProductType } from './productTypes'
import { isSport, normalize } from './text'

const CANDIDATES: Record<ProductType, string[]> = {
  phone: ['Tecnología', 'Informática'],
  laptop: ['Tecnología', 'Informática'],
  desktop: ['Tecnología', 'Informática'],
  tablet: ['Tecnología', 'Informática'],
  tv: ['Tecnología', 'Hogar'],
  audio: ['Tecnología', 'Hogar'],
  console: ['Tecnología'],
  camera: ['Tecnología'],
  smartwatch: ['Tecnología'],
  appliance: ['Hogar', 'Tecnología'],
  clothing: ['Ropa', 'Vestuario', 'Moda'],
  shoes: ['Calzado', 'Zapatillas'],
  accessory: ['Accesorios'],
  other: ['Otros'],
}

export const normalizeName = normalize

export function categoryCandidates(type: ProductType, name: string): string[] {
  const base = CANDIDATES[type] ?? ['Otros']
  if (isSport(name) && (type === 'clothing' || type === 'shoes' || type === 'accessory')) {
    return ['Deporte', ...base]
  }
  return base
}

export function suggestedCategory(type: ProductType, name: string): string {
  return categoryCandidates(type, name)[0] ?? 'Otros'
}

export function findCategory(
  categories: Array<{ id: string; name: string }>,
  candidates: string[],
): string | null {
  const normalized = categories.map((category) => ({ ...category, key: normalizeName(category.name) }))
  for (const candidate of candidates) {
    const key = normalizeName(candidate)
    const exact = normalized.find((category) => category.key === key)
    if (exact) return exact.id
  }
  for (const candidate of candidates) {
    const key = normalizeName(candidate)
    if (key.length < 3) continue
    const partial = normalized.find((category) => category.key.includes(key) || key.includes(category.key))
    if (partial) return partial.id
  }
  return null
}
