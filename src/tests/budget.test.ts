// src/tests/budget.test.ts
import { describe, expect, it } from 'vitest'
import { initialFilters } from '../context/reducer'
import { filterItems, totals } from '../lib/selectors'
import type { Item } from '../types'

function item(partial: Partial<Item>): Item {
  return {
    id: crypto.randomUUID(),
    name: 'Artículo',
    price: 0,
    quantity: 1,
    url: '',
    image: '',
    store: '',
    categoryId: 'otros',
    favorite: false,
    bought: false,
    boughtAt: null,
    targetDate: null,
    notes: '',
    sizeSystem: 'none',
    size: '',
    productType: 'other',
    specs: [],
    tracking: true,
    checkedAt: null,
    checkError: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...partial,
  }
}

describe('totals', () => {
  it('suma pendientes con cantidad', () => {
    const items = [
      item({ price: 1000, quantity: 2 }),
      item({ price: 500, bought: true, boughtAt: new Date().toISOString() }),
    ]
    const sums = totals(items)
    expect(sums.pendingTotal).toBe(2000)
    expect(sums.spentThisMonth).toBe(500)
    expect(sums.pendingCount).toBe(1)
  })
})

describe('filterItems', () => {
  it('deja los comprados al final en pendientes', () => {
    const items = [item({ name: 'Comprado', bought: true }), item({ name: 'Pendiente' })]
    const result = filterItems(items, initialFilters)
    expect(result[0].name).toBe('Pendiente')
    expect(result[1].name).toBe('Comprado')
  })

  it('filtra por busqueda', () => {
    const items = [item({ name: 'Zapatillas' }), item({ name: 'Teclado' })]
    const result = filterItems(items, { ...initialFilters, search: 'teclado' })
    expect(result).toHaveLength(1)
  })
})
