// server/store/migrate.ts
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct.js'
import { normalizeName } from '../../shared/categories.js'
import type { State } from '../types.js'

const BASE = [
  { id: 'tecnologia', name: 'Tecnología', color: '#0033A0' },
  { id: 'ropa', name: 'Ropa', color: '#A78BFA' },
  { id: 'calzado', name: 'Calzado', color: '#F59E0B' },
]

function ensureCategories(state: State): void {
  for (const base of BASE) {
    const exists = state.settings.categories.some(
      (category) => normalizeName(category.name) === normalizeName(base.name),
    )
    if (exists) continue
    state.settings.categories.push({
      ...base,
      favorite: false,
      order: state.settings.categories.length,
    })
  }
}

export function isState(value: unknown): value is State {
  const state = value as State | null
  return Boolean(state && Array.isArray(state.items) && state.settings && typeof state.settings === 'object')
}

export function migrateState(state: State): State {
  const previous = state.version ?? 1
  state.version = 2
  if (previous < 2) state.settings.theme = 'light'
  if (!Array.isArray(state.settings.categories)) state.settings.categories = []
  ensureCategories(state)
  for (const item of state.items) {
    if (!item.productType) item.productType = classifyProduct(`${item.name} ${item.url ?? ''}`)
    if (!Array.isArray(item.specs)) item.specs = []
    item.sizeSystem = sizeSystemFor(item.productType, item.name)
  }
  return state
}
