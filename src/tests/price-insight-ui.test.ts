// src/tests/price-insight-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CardDeal } from '../components/ItemCard/CardDeal'
import { PriceStatsPanel } from '../components/ItemMarket/PriceStatsPanel'
import { OfferList } from '../components/ItemMarket/OfferList'
import { StoreMoves } from '../components/ItemMarket/StoreMoves'
import type { Item, OfferView, PricePoint } from '../../shared/types'

const point = (price: number, store: string, daysAgo: number): PricePoint => ({
  price, store, source: 'bot', recordedAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
})

const item = (partial: Partial<Item> = {}): Item => ({
  id: 'item', name: 'Producto', price: 20000, quantity: 1, url: 'https://propia.cl/p',
  image: '', store: 'Propia', categoryId: 'otros', favorite: false, bought: false,
  boughtAt: null, targetDate: null, notes: '', sizeSystem: 'none', size: '',
  productType: 'other', specs: [], tracking: false, checkedAt: null, checkError: '',
  createdAt: '2026-12-17T12:00:00Z', updatedAt: '2026-12-17T12:00:00Z',
  targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown',
  priceLabel: '', checkWarning: '', priceStats: null, ...partial,
})

const offer = (partial: Partial<OfferView> = {}): OfferView => ({
  store: 'Otra', price: 15000, url: 'https://otra.cl/p', title: 'Producto',
  normalPrice: null, image: '', source: 'test', score: 1, seller: '', marketplace: false,
  seenAt: '2026-12-17T12:00:00Z', priceKind: 'normal', priceLabel: '', ...partial,
})

describe('sellos de descuento y mínimo histórico', () => {
  it('muestra descuento real, mínimo histórico y despacho en la tarjeta', () => {
    const html = renderToStaticMarkup(h(CardDeal, {
      item: item({
        price: 9000, normalPrice: 12000, shipping: 1500,
        priceInsight: { median: 10000, lowest: 9000, lowestAt: '2026-12-01T00:00:00Z', samples: 10 },
      }),
    }))
    expect(html).toContain('Descuento real')
    expect(html).toContain('Mínimo histórico')
    expect(html).toContain('Despacho $1.500')
    expect(html).toContain('Total $10.500')
  })

  it('marca descuento inflado cuando el precio normal supera la mediana', () => {
    const html = renderToStaticMarkup(h(CardDeal, {
      item: item({
        price: 15000, normalPrice: 25000,
        priceInsight: { median: 15000, lowest: 14500, lowestAt: '2026-12-01T00:00:00Z', samples: 10 },
      }),
    }))
    expect(html).toContain('Descuento inflado')
    expect(html).toContain('Cerca del mínimo')
  })
})

describe('estadísticas ampliadas', () => {
  it('muestra mediana, mínimo histórico y sello de descuento', () => {
    const points = [point(12000, 'A', 40), point(14000, 'B', 30), point(13000, 'C', 20), point(12000, 'D', 5)]
    const html = renderToStaticMarkup(h(PriceStatsPanel, {
      points, current: 9000, targetPrice: 0, normalPrice: 12000,
      insight: { median: 13000, lowest: 8800, lowestAt: '2026-10-01T00:00:00Z', samples: 10 },
    }))
    expect(html).toContain('Mediana (90 días)')
    expect(html).toContain('Mínimo histórico')
    expect(html).toContain('$8.800')
    expect(html).toContain('Descuento real')
    expect(html).toContain('Cerca del mínimo')
  })
})

describe('ofertas con despacho y movimientos por tienda', () => {
  it('muestra total con despacho, precio anterior y mínimo de 90 días', () => {
    const html = renderToStaticMarkup(h(OfferList, {
      offers: [offer({ price: 15000, shipping: 2000, previousPrice: 18000, minPrice90: 14000 })],
      price: 20000, ownUrl: 'https://propia.cl/p', itemName: 'Producto', ownShipping: 1000,
    }))
    expect(html).toContain('$17.000')
    expect(html).toContain('Incluye $2.000 despacho')
    expect(html).toContain('Bajó desde $18.000')
    expect(html).toContain('Mín. 90d $14.000')
    expect(html).toContain('−$4.000')
  })

  it('lista solo tiendas que bajaron, ordenadas por caída', () => {
    const html = renderToStaticMarkup(h(StoreMoves, {
      offers: [
        offer({ store: 'Leve', price: 19000, previousPrice: 20000 }),
        offer({ store: 'Fuerte', price: 10000, previousPrice: 15000 }),
        offer({ store: 'Subió', price: 22000, previousPrice: 20000 }),
      ],
    }))
    expect(html).toContain('Quién bajó')
    expect(html).toContain('Fuerte')
    expect(html).toContain('Leve')
    expect(html).not.toContain('Subió')
    expect(html.indexOf('Fuerte')).toBeLessThan(html.indexOf('Leve'))
    expect(html).toContain('−33%')
  })
})
