// server/store/migrate.ts
import { classifyProduct, normalize, sizeSystemFor } from '../../shared/classifyProduct.js'
import { normalizeName } from '../../shared/categories.js'
import type { Item, State } from '../types.js'

const BASE = [
  { id: 'tecnologia', name: 'Tecnología', color: '#5B8DEF' },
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

function technologyId(state: State): string | null {
  const found = state.settings.categories.find(
    (category) => normalizeName(category.name) === 'tecnologia',
  )
  return found?.id ?? null
}

function enrichS25(item: Item, state: State): void {
  if (!normalize(item.name).includes('s25 ultra')) return
  item.productType = 'phone'
  if (item.specs.length === 0) {
    item.specs = [
      { label: 'Marca', value: 'Samsung' },
      { label: 'Modelo', value: 'Galaxy S25 Ultra' },
      { label: 'Almacenamiento', value: '256 GB' },
    ]
  }
  if (!item.categoryId || item.categoryId === 'otros') {
    item.categoryId = technologyId(state) ?? item.categoryId
  }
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
    if (previous < 2) enrichS25(item, state)
  }
  return state
}
