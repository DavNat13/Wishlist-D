// src/lib/selectors.ts
import type { Item, ProductType, State } from '../types'
import { dealItems } from './deals'

export type SortKey = 'recent' | 'price-asc' | 'price-desc' | 'priority' | 'target'

export interface Filters {
  tab: 'pending' | 'bought' | 'deals'
  search: string
  categoryId: string
  type: ProductType | 'all'
  favoritesOnly: boolean
  sort: SortKey
}

export function filterItems(items: Item[], filters: Filters): Item[] {
  const term = filters.search.trim().toLowerCase()
  const base = items.filter((item) => {
    if (filters.categoryId !== 'all' && item.categoryId !== filters.categoryId) return false
    if (filters.type !== 'all' && item.productType !== filters.type) return false
    if (filters.favoritesOnly && !item.favorite) return false
    if (term) {
      const haystack = [item.name, item.store, item.notes, ...item.specs.flatMap((spec) => [spec.label, spec.value])]
      if (!haystack.join(' ').toLowerCase().includes(term)) return false
    }
    return true
  })
  const bought = base.filter((item) => item.bought)
  const pending = base.filter((item) => !item.bought)
  if (filters.tab === 'bought') return sortItems(bought, filters.sort)
  if (filters.tab === 'deals') return sortItems(dealItems(base), filters.sort)
  return sortItems(pending, filters.sort)
}

function sortItems(items: Item[], sort: SortKey): Item[] {
  const copy = [...items]
  if (sort === 'price-asc') return copy.sort((a, b) => a.price * a.quantity - b.price * b.quantity)
  if (sort === 'price-desc') return copy.sort((a, b) => b.price * b.quantity - a.price * a.quantity)
  if (sort === 'priority') return copy.sort((a, b) => Number(b.favorite) - Number(a.favorite))
  if (sort === 'target') return copy.sort((a, b) => (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999'))
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function totals(items: Item[]) {
  const pending = items.filter((item) => !item.bought)
  const bought = items.filter((item) => item.bought)
  const now = new Date()
  const monthBought = bought.filter((item) => {
    if (!item.boughtAt) return false
    const date = new Date(item.boughtAt)
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
  })
  return {
    pendingCount: pending.length,
    boughtCount: bought.length,
    pendingTotal: pending.reduce((sum, item) => sum + item.price * item.quantity, 0),
    spentTotal: bought.reduce((sum, item) => sum + item.price * item.quantity, 0),
    spentThisMonth: monthBought.reduce((sum, item) => sum + item.price * item.quantity, 0),
    savedThisMonth: monthBought.reduce((sum, item) => sum + item.savedAmount * item.quantity, 0),
  }
}

export function categoryOf(state: State, id: string) {
  return state.settings.categories.find((category) => category.id === id)
}
