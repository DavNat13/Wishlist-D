// src/tests/store-offers.test.ts
import { describe, expect, it } from 'vitest'
import { mergeOffers } from '../lib/storeOffers'
import type { OfferSummary, OfferView } from '../../shared/types'

const summary = (store: string, price: number, url: string, shipping: number | null = null): OfferSummary => ({
  store, title: store, price, url, shipping, normalPrice: null, priceKind: 'normal', priceLabel: '',
  seller: store, marketplace: false,
})

const view = (store: string, price: number, url: string, extra: Partial<OfferView> = {}): OfferView => ({
  ...summary(store, price, url),
  image: '', source: 'solotodo', score: 1, seenAt: '2026-12-27T12:00:00Z', ...extra,
})

describe('ofertas de la tarjeta', () => {
  it('usa las ofertas del comparador cuando todavía no hay ofertas guardadas', () => {
    const merged = mergeOffers([], [
      summary('Falabella', 799990, 'https://falabella.cl/p'),
      summary('Lider', 769990, 'https://lider.cl/p'),
    ])
    expect(merged.map((offer) => offer.store)).toEqual(['Lider', 'Falabella'])
    expect(merged[0]).toMatchObject({ source: 'comparador', previousPrice: null })
  })

  it('prioriza las ofertas guardadas con historial y ordena por precio con despacho', () => {
    const stored = view('Lider', 769990, 'https://lider.cl/p', { previousPrice: 799990 })
    const merged = mergeOffers([stored], [
      summary('Lider', 769990, 'https://lider.cl/p'),
      summary('Paris', 760000, 'https://paris.cl/p', 15000),
      summary('Falabella', 799990, 'https://falabella.cl/p'),
    ])
    expect(merged.map((offer) => offer.store)).toEqual(['Lider', 'Paris', 'Falabella'])
    expect(merged[0].previousPrice).toBe(799990)
    expect(merged).toHaveLength(3)
  })
})
