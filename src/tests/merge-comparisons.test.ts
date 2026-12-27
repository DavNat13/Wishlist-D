// src/tests/merge-comparisons.test.ts
import { describe, expect, it } from 'vitest'
import { mergeComparisons } from '../../server/market/mergeOffers'
import type { Offer } from '../../server/market/types'

const offer = (store: string, price: number, source: Offer['source'], extra: Partial<Offer> = {}): Offer => ({
  store, title: store, price, url: `https://${store.toLowerCase().replace(/\s+/g, '')}.cl/${price}`,
  normalPrice: null, image: '', available: true, source, seller: store, marketplace: false, ...extra,
})

describe('unión de ofertas de SoloToDo y tiendas directas', () => {
  it('deja la oferta más barata por tienda y conserva marketplace aparte', () => {
    const solo = {
      offers: [
        offer('Paris', 900000, 'solotodo'),
        offer('Paris Marketplace', 950000, 'solotodo', { seller: 'SAMSUNG', marketplace: true }),
        offer('Falabella', 850000, 'solotodo'),
      ],
      scores: [0.92, 0.95, 0.98],
      marketRef: 'solotodo:382346',
      failed: [],
    }
    const web = {
      offers: [
        offer('Paris', 880000, 'retail', { seller: 'Paris' }),
        offer('Falabella', 870000, 'falabella'),
        offer('Hites', 800000, 'retail', { seller: 'Hites' }),
      ],
      scores: [0.85, 0.9, 0.88],
      marketRef: '',
      failed: ['Puma'],
    }
    const merged = mergeComparisons(solo, web)
    expect(merged.offers.map((item) => `${item.store}:${item.price}:${item.source}`)).toEqual([
      'Hites:800000:retail',
      'Falabella:850000:solotodo',
      'Paris:880000:retail',
      'Paris Marketplace:950000:solotodo',
    ])
    expect(merged.scores).toEqual([0.88, 0.98, 0.85, 0.95])
    expect(merged.marketRef).toBe('solotodo:382346')
    expect(merged.failed).toEqual(['Puma'])
  })

  it('prefiere SoloToDo cuando empatan precio y suma fallos de ambas fuentes', () => {
    const merged = mergeComparisons(
      { offers: [offer('Paris', 900000, 'solotodo')], scores: [1], marketRef: 'solotodo:1', failed: [] },
      { offers: [offer('Paris', 900000, 'retail')], scores: [0.8], marketRef: '', failed: ['Paris'] },
      ['SoloTodo'],
    )
    expect(merged.offers).toMatchObject([{ store: 'Paris', source: 'solotodo', price: 900000 }])
    expect(merged.scores).toEqual([1])
    expect(merged.failed).toEqual(['Paris', 'SoloTodo'])
  })

  it('funciona cuando falta una de las dos fuentes', () => {
    const web = { offers: [offer('Asics', 55992, 'retail')], scores: [0.9], marketRef: '', failed: [] }
    expect(mergeComparisons(null, web)).toMatchObject({ offers: [{ store: 'Asics' }], marketRef: '', failed: [] })
    expect(mergeComparisons(web, null).offers).toHaveLength(1)
  })
})
