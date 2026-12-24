// src/tests/alternatives.test.ts
import { describe, expect, it } from 'vitest'
import { pickAlternatives } from '../lib/alternatives'
import type { SearchOffer } from '../../shared/types'

function offer(store: string, price: number, shipping: number | null = null, url = `https://${store}.cl/p`): SearchOffer {
  return {
    store, price, shipping, url, title: 'Producto', normalPrice: null, seller: '', marketplace: false,
    priceKind: 'normal', priceLabel: '', image: '', score: 1,
  }
}

describe('alternativas más baratas', () => {
  it('excluye la tienda propia, descarta totales no menores y ordena por total', () => {
    const offers = [
      offer('propia', 9000, 0, 'https://www.propia.cl/p'),
      offer('cara', 12000, 0),
      offer('barata', 10000, 1000),
      offer('gratis', 10500, 0),
      offer('sin-despacho', 11000, null),
    ]
    const result = pickAlternatives(offers, 'https://propia.cl/p', 11500)
    expect(result.map((entry) => entry.store)).toEqual(['gratis', 'barata', 'sin-despacho'])
    expect(result.find((entry) => entry.store === 'barata')).toMatchObject({ total: 11000, shipping: 1000 })
  })

  it('deduplica por URL y respeta el límite', () => {
    const offers = [
      offer('a', 5000, 0, 'https://a.cl/1'),
      offer('a', 5000, 0, 'https://a.cl/1'),
      offer('b', 6000, 0, 'https://b.cl/1'),
    ]
    expect(pickAlternatives(offers, '', 20000, 1).map((entry) => entry.store)).toEqual(['a'])
    expect(pickAlternatives(offers, '', 20000)).toHaveLength(2)
  })

  it('solo considera ofertas con coincidencia exacta', () => {
    const offers = [
      { ...offer('exacta', 9000), score: 0.9 },
      { ...offer('spalding', 5000), score: 0.4 },
    ]
    expect(pickAlternatives(offers, '', 20000).map((entry) => entry.store)).toEqual(['exacta'])
  })
})
