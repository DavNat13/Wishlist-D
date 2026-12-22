// src/tests/lowest-price.test.ts
import { describe, expect, it } from 'vitest'
import { hasSaving, lowestPrice } from '../lib/lowestPrice'
import type { Item } from '../../shared/types'

function item(partial: Partial<Item> = {}): Item {
  return {
    id: 'item', name: 'Producto', price: 20000, quantity: 1, url: 'https://tienda.cl/1',
    image: '', store: 'Tienda', categoryId: 'otros', favorite: false, bought: false, boughtAt: null,
    targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '',
    checkWarning: '', priceStats: null, targetDate: null, notes: '', sizeSystem: 'none', size: '',
    productType: 'other', specs: [], tracking: true, checkedAt: null, checkError: '',
    createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', ...partial,
  }
}

describe('precio más bajo entre tiendas', () => {
  it('usa la oferta más barata cuando es menor que el precio propio', () => {
    const low = lowestPrice(item({
      bestOffer: {
        store: 'Paris', price: 15000, url: 'https://paris.cl/1', priceKind: 'card',
        priceLabel: 'Con tarjeta', normalPrice: 19000,
      },
    }))
    expect(low).toMatchObject({
      price: 15000, store: 'Paris', fromOffer: true, saving: 5000, ownPrice: 20000, normalPrice: 19000,
    })
    expect(hasSaving(item({
      bestOffer: { store: 'Paris', price: 15000, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null },
    }))).toBe(true)
  })

  it('mantiene el precio propio si no hay oferta o la oferta es más cara', () => {
    expect(lowestPrice(item())).toMatchObject({ price: 20000, store: 'Tienda', fromOffer: false, saving: 0 })
    const low = lowestPrice(item({
      bestOffer: { store: 'Paris', price: 25000, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null },
    }))
    expect(low).toMatchObject({ price: 20000, fromOffer: false })
    expect(hasSaving(item({ bestOffer: { store: 'Paris', price: 19500, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null } }))).toBe(false)
  })

  it('no reemplaza el precio de un artículo comprado', () => {
    const low = lowestPrice(item({
      bought: true,
      bestOffer: { store: 'Paris', price: 15000, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null },
    }))
    expect(low).toMatchObject({ price: 20000, fromOffer: false })
  })

  it('suma el despacho al comparar ofertas y calcula el total', () => {
    const low = lowestPrice(item({
      price: 20000, shipping: 2000,
      bestOffer: { store: 'Paris', price: 15000, shipping: 1000, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null },
    }))
    expect(low).toMatchObject({
      price: 15000, shipping: 1000, total: 16000, fromOffer: true, saving: 6000, ownShipping: 2000, ownTotal: 22000,
    })
    const tie = lowestPrice(item({
      price: 20000, shipping: 0,
      bestOffer: { store: 'Paris', price: 15000, shipping: 5000, url: 'https://paris.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null },
    }))
    expect(tie).toMatchObject({ price: 20000, total: 20000, fromOffer: false, ownShipping: 0 })
  })

  it('muestra el despacho propio cuando no hay oferta mejor', () => {
    const low = lowestPrice(item({ shipping: 2990 }))
    expect(low).toMatchObject({ price: 20000, shipping: 2990, total: 22990, fromOffer: false })
  })
})
