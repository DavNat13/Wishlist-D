// src/tests/preview-referential.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReadResult } from '../../server/market/reader'
import type { Offer } from '../../server/market/types'

const market = vi.hoisted(() => ({ compare: vi.fn() }))

vi.mock('../../server/market/compare.js', () => ({
  compare: market.compare,
  hostOf: (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\d?\./, '')
    } catch {
      return ''
    }
  },
}))

const { applyReferential } = await import('../../server/market/previewCompare.js')

function offer(store: string, title: string, price: number): Offer {
  return {
    store, title, price, normalPrice: null, url: `https://${store.toLowerCase()}.cl/p`, image: '',
    available: true, source: 'retail', priceKind: 'normal', priceLabel: 'Precio normal',
  }
}

function result(overrides: Partial<ReadResult> = {}): ReadResult {
  return {
    name: 'Samsung Galaxy S26 256gb Black', price: null, image: '', store: 'Mercadolibre',
    currency: 'CLP', sizeSystem: 'none', productType: 'phone', specs: [], source: 'slug',
    partial: true, priceKind: 'unknown', priceLabel: '', normalPrice: null, available: null,
    brand: '', marketRef: '', ...overrides,
  }
}

beforeEach(() => {
  market.compare.mockReset()
  market.compare.mockResolvedValue({
    offers: [offer('Lider', 'Samsung Galaxy S26 256 GB Negro', 769990), offer('Paris', 'Samsung Galaxy S26 256 GB', 799990)],
    scores: [0.9, 0.8], marketRef: 'solotodo:382346', failed: [],
  })
})

describe('precio referencial del preview', () => {
  it('no completa ofertas si el nombre es solo el de la tienda', async () => {
    const item = result({ name: 'Mercado Libre', store: 'Mercadolibre', productType: 'other' })
    await applyReferential(item, 'https://meli.la/2LG4Tww')
    expect(market.compare).not.toHaveBeenCalled()
    expect(item.price).toBeNull()
    expect(item.priceReferential).toBeUndefined()
  })

  it('no completa ofertas si el nombre está vacío', async () => {
    const item = result({ name: '' })
    await applyReferential(item, 'https://meli.la/2LG4Tww')
    expect(market.compare).not.toHaveBeenCalled()
  })

  it('usa la oferta más barata como referencial y guarda de qué tienda viene', async () => {
    const item = result()
    await applyReferential(item, 'https://www.mercadolibre.cl/samsung-galaxy-s26-256gb-black/p/MLC65560106')
    expect(item).toMatchObject({
      price: 769990,
      store: 'Mercadolibre',
      priceReferential: true,
      referentialStore: 'Lider',
      partial: false,
    })
    expect(item.offers).toHaveLength(2)
  })
})
