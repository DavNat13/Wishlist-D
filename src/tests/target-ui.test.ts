// src/tests/target-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CardDeal } from '../components/ItemCard/CardDeal'
import { ItemDetail } from '../components/ItemDetail/ItemDetail'
import { draftFrom, draftPayload, emptyDraft } from '../components/ItemModal/draft'
import { ToastProvider } from '../hooks/useToast'
import type { Item } from '../../shared/types'

const noop = () => {}
const item = (partial: Partial<Item> = {}): Item => ({
  id: 'item', name: 'Producto', price: 26000, quantity: 1, url: 'https://own.example/item',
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

describe('precio objetivo en el draft', () => {
  it('inicializa en 0 y limpia el objetivo vacío al guardar', () => {
    expect(emptyDraft('otros').targetPrice).toBe(0)
    expect(draftPayload(emptyDraft('otros')).targetPrice).toBeNull()
  })

  it('carga el objetivo del ítem y lo redondea en el payload', () => {
    expect(draftFrom(item({ targetPrice: 25000 })).targetPrice).toBe(25000)
    expect(draftFrom(item({ targetPrice: null })).targetPrice).toBe(0)
    const draft = { ...emptyDraft('otros'), targetPrice: 25000.6 }
    expect(draftPayload(draft).targetPrice).toBe(25001)
  })
})

describe('chip de precio objetivo', () => {
  it('muestra el objetivo pendiente sin marcar is-hit', () => {
    const html = renderToStaticMarkup(h(CardDeal, { item: item({ targetPrice: 25000 }) }))
    expect(html).toContain('deal__target')
    expect(html).toContain('Objetivo')
    expect(html).toContain('$25.000')
    expect(html).not.toContain('is-hit')
  })

  it('marca is-hit cuando el precio está en el objetivo', () => {
    const html = renderToStaticMarkup(h(CardDeal, { item: item({ price: 25000, targetPrice: 25000 }) }))
    expect(html).toContain('deal__target')
    expect(html).toContain('is-hit')
  })

  it('no muestra objetivo en comprados', () => {
    const html = renderToStaticMarkup(h(CardDeal, { item: item({ targetPrice: 25000, bought: true }) }))
    expect(html).not.toContain('deal__target')
  })

  it('muestra el objetivo y En tu objetivo en el detalle', () => {
    const hit = detail(item({ price: 25000, targetPrice: 25000 }))
    expect(hit).toContain('Objetivo')
    expect(hit).toContain('$25.000')
    expect(hit).toContain('En tu objetivo')
    const pending = detail(item({ price: 26000, targetPrice: 25000 }))
    expect(pending).toContain('Objetivo')
    expect(pending).not.toContain('En tu objetivo')
    expect(detail(item({ targetPrice: null }))).not.toContain('Objetivo')
  })
})
