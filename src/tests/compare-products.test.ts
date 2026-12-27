// src/tests/compare-products.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CompareBar } from '../components/Compare/CompareBar'
import { CompareDialog } from '../components/Compare/CompareDialog'
import { ItemCard } from '../components/ItemCard/ItemCard'
import { compareSpecRows, priceFacts, MAX_COMPARE } from '../lib/compareProducts'
import type { Item } from '../../shared/types'

const noop = () => {}
const base = (id: string, partial: Partial<Item> = {}): Item => ({
  id, name: `Producto ${id}`, price: 20000, quantity: 1, url: `https://${id}.example/item`,
  image: '', store: 'Tienda propia', categoryId: 'tecnologia', favorite: false, bought: false,
  boughtAt: null, targetDate: null, notes: '', sizeSystem: 'none', size: '',
  productType: 'phone', specs: [], tracking: false, checkedAt: null, checkError: '',
  createdAt: '2026-12-17T12:00:00Z', updatedAt: '2026-12-17T12:00:00Z',
  targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown',
  priceLabel: '', checkWarning: '', priceStats: null, ...partial,
})

describe('comparador de productos', () => {
  it('une especificaciones, ordena por esquema y marca diferencias', () => {
    const a = base('a', { specs: [{ label: 'Marca', value: 'Samsung' }, { label: 'RAM', value: '12 GB' }, { label: 'Color', value: 'Negro' }] })
    const b = base('b', { specs: [{ label: 'Color', value: 'Negro' }, { label: 'RAM', value: '8 GB' }, { label: 'Batería', value: '5000 mAh' }] })
    const rows = compareSpecRows([a, b])
    expect(rows.map((row) => row.label)).toEqual(['Marca', 'RAM', 'Batería', 'Color'])
    expect(rows.find((row) => row.label === 'RAM')).toMatchObject({ values: ['12 GB', '8 GB'], differs: true })
    expect(rows.find((row) => row.label === 'Color')).toMatchObject({ values: ['Negro', 'Negro'], differs: false })
    expect(rows.find((row) => row.label === 'Batería')).toMatchObject({ values: ['', '5000 mAh'], differs: true })
  })

  it('resume precio, mejor oferta, despacho y objetivo', () => {
    const item = base('a', {
      price: 20000, shipping: 2000, targetPrice: 16000,
      bestOffer: { store: 'Otra', price: 15000, url: 'https://otra.example/a', priceKind: 'offer', priceLabel: 'Oferta', normalPrice: 18000, shipping: 0 },
      priceInsight: { median: 19000, lowest: 14000, lowestAt: '2026-12-01T00:00:00Z', samples: 8 },
    })
    const fact = priceFacts(item)
    expect(fact).toMatchObject({
      own: 20000, ownTotal: 22000, best: 15000, bestTotal: 15000, bestStore: 'Otra',
      saving: 7000, fromOffer: true, shipping: 0, target: 16000, targetHit: true, median: 19000, lowest: 14000,
    })
    expect(fact.deal).toBe('Descuento real')
  })

  it('muestra la tabla comparativa con resumen, precio y especificaciones', () => {
    const a = base('a', { name: 'Galaxy S25', specs: [{ label: 'RAM', value: '12 GB' }, { label: 'Color', value: 'Negro' }], price: 800000 })
    const b = base('b', { name: 'Galaxy S25 Plus', specs: [{ label: 'RAM', value: '12 GB' }, { label: 'Color', value: 'Azul' }], price: 700000 })
    const html = renderToStaticMarkup(h(CompareDialog, {
      items: [a, b], categories: [{ id: 'tecnologia', name: 'Tecnología', color: '#0033A0', favorite: true, order: 0 }],
      onClose: noop, onRemove: noop,
    }))
    expect(html).toContain('Comparador de productos')
    expect(html).toContain('Solo diferencias')
    expect(html).toContain('Resumen')
    expect(html).toContain('Precio y compra')
    expect(html).toContain('Características y especificaciones')
    expect(html).toContain('Galaxy S25 Plus')
    expect(html).toContain('Tecnología')
    expect(html).toContain('RAM')
    expect(html).toContain('Azul')
    expect(html).toContain('is-best')
  })

  it('la barra permite comparar desde dos productos y la tarjeta marca la selección', () => {
    const a = base('a')
    const b = base('b')
    const bar = renderToStaticMarkup(h(CompareBar, { items: [a, b], onCompare: noop, onRemove: noop, onClear: noop }))
    expect(bar).toContain(`2 de ${MAX_COMPARE}`)
    expect(bar).toContain('Comparar (2)')
    const card = renderToStaticMarkup(h(ItemCard, {
      item: a, compared: true, onToggleCompare: noop, onOpen: noop, onToggleFavorite: noop,
      onToggleBought: noop, onEdit: noop, onDelete: noop,
    }))
    expect(card).toContain('is-compared')
    expect(card).toContain('card__pick is-on')
    expect(card).toContain('aria-pressed="true"')
  })
})
