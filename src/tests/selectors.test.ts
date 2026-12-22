// src/tests/selectors.test.ts
import { describe, expect, it } from 'vitest'
import { filterItems, totals } from '../lib/selectors'
import type { Filters, SortKey } from '../lib/selectors'
import type { Item } from '../../shared/types'

function item(id: string, partial: Partial<Item> = {}): Item {
  return {
    id, name: id, price: 10000, quantity: 1, url: `https://${id}.cl`, image: '', store: 'Tienda',
    categoryId: 'otros', favorite: false, bought: false, boughtAt: null, targetPrice: null,
    paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '', checkWarning: '',
    priceStats: null, targetDate: null, notes: '', sizeSystem: 'none', size: '', productType: 'other',
    specs: [], tracking: true, checkedAt: null, checkError: '', createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z', ...partial,
  }
}

function filters(partial: Partial<Filters> = {}): Filters {
  return { tab: 'pending', search: '', categoryId: 'all', type: 'all', favoritesOnly: false, sort: 'recent', ...partial }
}

const items = [
  item('pendiente-a', { price: 30000, createdAt: '2026-12-03T00:00:00Z' }),
  item('comprado', { bought: true, price: 20000, createdAt: '2026-12-02T00:00:00Z', boughtAt: '2026-12-20T12:00:00Z', savedAmount: 5000 }),
  item('pendiente-b', { price: 10000, favorite: true, createdAt: '2026-12-01T00:00:00Z' }),
]

describe('filtros de la lista', () => {
  it('la pestaña Pendientes excluye los artículos comprados', () => {
    const result = filterItems(items, filters({ tab: 'pending' }))
    expect(result.map((entry) => entry.id)).toEqual(['pendiente-a', 'pendiente-b'])
  })

  it('la pestaña Comprados muestra solo los comprados', () => {
    const result = filterItems(items, filters({ tab: 'bought' }))
    expect(result.map((entry) => entry.id)).toEqual(['comprado'])
  })

  it('aplica búsqueda, categoría, tipo y favoritos solo sobre la pestaña activa', () => {
    expect(filterItems(items, filters({ search: 'comprado' }))).toEqual([])
    expect(filterItems(items, filters({ tab: 'bought', search: 'comprado' })).map((entry) => entry.id)).toEqual(['comprado'])
    expect(filterItems(items, filters({ favoritesOnly: true })).map((entry) => entry.id)).toEqual(['pendiente-b'])
    expect(filterItems(items, filters({ categoryId: 'no-existe' }))).toEqual([])
    expect(filterItems(items, filters({ type: 'shoes' }))).toEqual([])
  })

  it.each([
    ['recent', ['pendiente-a', 'pendiente-b']],
    ['price-asc', ['pendiente-b', 'pendiente-a']],
    ['price-desc', ['pendiente-a', 'pendiente-b']],
    ['priority', ['pendiente-b', 'pendiente-a']],
  ] as Array<[SortKey, string[]]>)('ordena por %s', (sort, expected) => {
    expect(filterItems(items, filters({ sort })).map((entry) => entry.id)).toEqual(expected)
  })

  it('calcula totales solo con los pendientes y lo gastado con los comprados', () => {
    expect(totals(items)).toMatchObject({
      pendingCount: 2, boughtCount: 1, pendingTotal: 40000, spentTotal: 20000, spentThisMonth: 20000,
    })
  })
})
