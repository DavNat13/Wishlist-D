// src/tests/deals.test.ts
import { describe, expect, it } from 'vitest'
import { dealItems, dealSaving, isRealDeal } from '../lib/deals'
import type { Item } from '../../shared/types'

function item(id: string, partial: Partial<Item> = {}): Item {
  return {
    id, name: id, price: 20000, quantity: 1, url: `https://${id}.cl`, image: '', store: 'Propia',
    categoryId: 'otros', favorite: false, bought: false, boughtAt: null, targetPrice: null,
    paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '', checkWarning: '',
    priceStats: null, targetDate: null, notes: '', sizeSystem: 'none', size: '', productType: 'other',
    specs: [], tracking: true, checkedAt: null, checkError: '', createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z', ...partial,
  }
}

const bestOffer = (price: number, shipping: number | null = null) => ({
  store: 'Otra', price, shipping, url: 'https://otra.cl/p', priceKind: 'normal' as const, priceLabel: '', normalPrice: null,
})

describe('feed de ofertas reales', () => {
  it('considera oferta más barata, descuento real y mínimo histórico', () => {
    expect(isRealDeal(item('oferta', { bestOffer: bestOffer(15000) }))).toBe(true)
    expect(isRealDeal(item('real', {
      price: 9000, normalPrice: 12000,
      priceInsight: { median: 10000, lowest: 8000, lowestAt: '2026-12-01T00:00:00Z', samples: 10 },
    }))).toBe(true)
    expect(isRealDeal(item('minimo', {
      price: 10000, priceInsight: { median: 12000, lowest: 10000, lowestAt: '2026-12-01T00:00:00Z', samples: 10 },
    }))).toBe(true)
  })

  it('descarta pendientes sin señal real y artículos comprados', () => {
    expect(isRealDeal(item('normal'))).toBe(false)
    expect(isRealDeal(item('caro', {
      price: 15000, normalPrice: 20000,
      priceInsight: { median: 15000, lowest: 12000, lowestAt: '2026-12-01T00:00:00Z', samples: 10 },
    }))).toBe(false)
    expect(isRealDeal(item('comprado', { bought: true, bestOffer: bestOffer(10000) }))).toBe(false)
  })

  it('ordena por ahorro y calcula el ahorro contra precio normal', () => {
    const list = dealItems([
      item('leve', { bestOffer: bestOffer(18000) }),
      item('fuerte', { bestOffer: bestOffer(10000) }),
      item('normal', { price: 9000, normalPrice: 12000, priceInsight: { median: 10000, lowest: 8000, lowestAt: '2026-12-01T00:00:00Z', samples: 10 } }),
    ])
    expect(list.map((entry) => entry.id)).toEqual(['fuerte', 'normal', 'leve'])
    expect(dealSaving(list[1])).toBe(3000)
  })
})
