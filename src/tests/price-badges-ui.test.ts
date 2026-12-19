// src/tests/price-badges-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CardDeal } from '../components/ItemCard/CardDeal'
import { ItemDetail } from '../components/ItemDetail/ItemDetail'
import { OfferList } from '../components/ItemMarket/OfferList'
import { NotificationPanel } from '../components/Notifications/NotificationPanel'
import { ToastProvider } from '../hooks/useToast'
import type { Item, Notice, OfferView, PriceKind } from '../../shared/types'

const noop = () => {}
const offer = (priceKind: PriceKind, priceLabel = ''): OfferView => ({
  store: 'Tienda alternativa', price: 15000, url: 'https://other.example/item',
  title: 'Producto', normalPrice: 20000, image: '', source: 'test', score: 1,
  seller: '', marketplace: false, seenAt: '2026-12-17T12:00:00Z', priceKind, priceLabel,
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
const detail = (value: Item) => renderToStaticMarkup(
  h(ToastProvider, { children: h(ItemDetail, { item: value, onClose: noop, onEdit: noop, onToggleFavorite: noop,
    onToggleBought: noop, onDelete: noop, onState: noop }) }),
)

describe('insignias de condición de precio', () => {
  it.each([
    ['card', '', 'Con tarjeta'],
    ['card', 'Con tarjeta CMR', 'Con tarjeta CMR'],
    ['offer', '', 'Precio oferta'],
  ] as const)('muestra %s con etiqueta %s en tarjeta, oferta y detalle', (kind, label, expected) => {
    const value = offer(kind, label)
    const card = renderToStaticMarkup(h(CardDeal, { item: item({ bestOffer: value }) }))
    expect(card).toContain(`class="deal__tag deal__tag--${kind}">${expected}</span>`)
    expect(card).toContain('title="Ahorras')
    expect(card).toContain('href="https://other.example/item"')
    const list = renderToStaticMarkup(h(OfferList, { offers: [value], price: 20000, ownUrl: '', itemName: 'Producto' }))
    expect(list).toContain(`class="offer__tag offer__tag--${kind}">${expected}</span>`)
    expect(detail(item({ priceKind: kind, priceLabel: label }))).toContain(`class="detail__tag">${expected}</span>`)
  })

  it.each(['normal', 'unknown'] as const)('no inventa insignias para %s aunque exista descuento', (kind) => {
    const value = offer(kind, 'No mostrar')
    expect(renderToStaticMarkup(h(CardDeal, { item: item({ bestOffer: value }) }))).not.toContain('deal__tag')
    expect(renderToStaticMarkup(h(OfferList, { offers: [value], price: 20000, ownUrl: '', itemName: 'Producto' }))).not.toContain('offer__tag')
    expect(detail(item({ priceKind: kind, priceLabel: 'No mostrar' }))).not.toContain('detail__tag')
  })

  it('conserva el umbral y no muestra enlaces para artículos comprados', () => {
    expect(renderToStaticMarkup(h(CardDeal, { item: item({ bestOffer: { ...offer('card'), price: 19500 } }) }))).toBe('')
    expect(renderToStaticMarkup(h(CardDeal, { item: item({ bestOffer: offer('card'), bought: true }) }))).not.toContain('<a')
  })

  it('escapa las etiquetas como texto', () => {
    const html = detail(item({ priceKind: 'card', priceLabel: '<script>alert(1)</script>' }))
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>')
  })

  it('muestra revisión parcial y fallo total por separado', () => {
    const partial = detail(item({ checkWarning: 'Sin respuesta de: Multitiendas' }))
    expect(partial).toContain('Revisión parcial')
    expect(partial).toContain('Sin respuesta de: Multitiendas')
    expect(partial).not.toContain('La última revisión falló')
    const failed = detail(item({ checkError: 'sin_precio: comparador' }))
    expect(failed).toContain('La última revisión falló')
    expect(failed).toContain('sin_precio: comparador')
    expect(failed).not.toContain('Revisión parcial')
  })
})

describe('iconos de avisos nuevos', () => {
  it.each([['target_hit', 'target'], ['date_soon', 'calendar-clock']] as const)('%s usa su icono', (kind, icon) => {
    const notice: Notice = {
      id: 1, itemId: 'item', kind, title: 'Aviso', body: '', url: '', read: false,
      createdAt: '2026-12-17T12:00:00Z',
    }
    const html = renderToStaticMarkup(h(NotificationPanel, { notices: [notice], unread: 1, onChoose: noop, onReadAll: noop }))
    expect(html).toContain(`lucide-${icon}`)
  })
})
