// src/tests/card-compare-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ItemCard } from '../components/ItemCard/ItemCard'
import { ItemDetail } from '../components/ItemDetail/ItemDetail'
import { OfferList } from '../components/ItemMarket/OfferList'
import { ToastProvider } from '../hooks/useToast'
import type { Item, OfferView } from '../../shared/types'

const noop = () => {}
const offer = (index: number): OfferView => ({
  store: `Tienda ${index}`, price: 15000 + index * 100, url: `https://tienda${index}.example/item`,
  title: 'Producto', normalPrice: null, image: '', source: 'test', score: 1, seller: '',
  marketplace: false, seenAt: '2026-12-17T12:00:00Z', priceKind: 'normal', priceLabel: '',
})
const item = (partial: Partial<Item> = {}): Item => ({
  id: 'item', name: 'Producto', price: 20000, quantity: 1, url: 'https://own.example/item',
  image: '', store: 'Mi tienda', categoryId: 'otros', favorite: false, bought: false,
  boughtAt: null, targetDate: null, notes: '', sizeSystem: 'none', size: '',
  productType: 'other', specs: [], tracking: false, checkedAt: null, checkError: '',
  createdAt: '2026-12-17T12:00:00Z', updatedAt: '2026-12-17T12:00:00Z',
  targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown',
  priceLabel: '', checkWarning: '', priceStats: null, ...partial,
})

describe('comparador en las tarjetas del home y en el detalle', () => {
  it('muestra el comparador automático dentro de la tarjeta, sin botón que lo despliegue', () => {
    const html = renderToStaticMarkup(h(ItemCard, {
      item: item(), onOpen: noop, onToggleFavorite: noop, onToggleBought: noop, onEdit: noop, onDelete: noop,
    }))
    expect(html).toContain('Comparador de precios')
    expect(html).toContain('Buscando en otras tiendas')
    expect(html).not.toContain('aria-expanded')
    expect(html).not.toContain('card__compare-btn')
  })

  it('oculta el comparador en tarjetas compradas', () => {
    const html = renderToStaticMarkup(h(ItemCard, {
      item: item({ bought: true }), onOpen: noop, onToggleFavorite: noop, onToggleBought: noop, onEdit: noop, onDelete: noop,
    }))
    expect(html).not.toContain('Comparador de precios')
  })

  it('muestra el comparador de precios dentro del detalle', () => {
    const html = renderToStaticMarkup(h(ToastProvider, {
      children: h(ItemDetail, {
        item: item({ checkWarning: 'Sin respuesta de: Multitiendas' }), onClose: noop, onEdit: noop,
        onToggleFavorite: noop, onToggleBought: noop, onDelete: noop, onState: noop,
      }),
    }))
    expect(html).toContain('Historial de precios')
    expect(html).toContain('Revisión parcial')
    expect(html).toContain('Comparador de precios')
    expect(html).toContain('Buscando en otras tiendas')
    expect(html).toContain('card__compare--detail')
  })

  it('limita las ofertas visibles en la tarjeta y permite abrir el resto', () => {
    const offers = Array.from({ length: 6 }, (_, index) => offer(index))
    const html = renderToStaticMarkup(h(OfferList, {
      offers, price: 20000, ownUrl: 'https://own.example/item', itemName: 'Producto', limit: 4,
    }))
    expect(html.match(/class="offers__row/g)).toHaveLength(4)
    expect(html).toContain('Ver todas las tiendas (6)')
  })
})
