// src/tests/compare-combine.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Offer } from '../../server/market/types'

const mocks = vi.hoisted(() => {
  const searcher = () => ({ search: vi.fn(async (): Promise<Offer[]> => []) })
  return {
    abc: searcher(), easy: searcher(), falabella: searcher(), magento: searcher(), retail: searcher(),
    shopify: searcher(), sodimac: searcher(), vtexStores: searcher(),
    solo: { findProduct: vi.fn(), offersFor: vi.fn(), supports: vi.fn(() => true) },
  }
})

vi.mock('../../server/market/abc.js', () => ({ abc: mocks.abc }))
vi.mock('../../server/market/easy.js', () => ({ easy: mocks.easy }))
vi.mock('../../server/market/falabella.js', () => ({ falabella: mocks.falabella }))
vi.mock('../../server/market/magento.js', () => ({ magento: mocks.magento }))
vi.mock('../../server/market/retail.js', () => ({ retail: mocks.retail }))
vi.mock('../../server/market/shopify.js', () => ({ shopify: mocks.shopify }))
vi.mock('../../server/market/sodimac.js', () => ({ sodimac: mocks.sodimac }))
vi.mock('../../server/market/vtex.js', () => ({ vtexStores: mocks.vtexStores }))
vi.mock('../../server/market/solotodo.js', () => ({
  findProduct: mocks.solo.findProduct,
  offersFor: mocks.solo.offersFor,
  supports: mocks.solo.supports,
}))

const { compare } = await import('../../server/market/compare.js')
const { clearMarketCache } = await import('../../server/market/cache.js')

const offer = (store: string, price: number, source: 'solotodo' | 'retail' | 'falabella', extra: Record<string, unknown> = {}) => ({
  store, title: 'Samsung Galaxy S26 256gb Black', price, url: `https://${store.toLowerCase().replace(/\s+/g, '')}.cl/p`,
  normalPrice: null, image: '', available: true, source, seller: store, marketplace: false, ...extra,
})

const product = { id: 382346, name: 'Samsung Galaxy S26 256gb Black', image: '', score: 1, brand: 'Samsung', specs: [] }

beforeEach(() => {
  clearMarketCache()
  for (const searcher of [mocks.abc, mocks.easy, mocks.falabella, mocks.magento, mocks.retail, mocks.shopify, mocks.sodimac, mocks.vtexStores]) {
    searcher.search.mockReset()
    searcher.search.mockResolvedValue([])
  }
  mocks.solo.findProduct.mockReset()
  mocks.solo.offersFor.mockReset()
  mocks.solo.supports.mockReset()
  mocks.solo.supports.mockReturnValue(true)
})

describe('comparador con SoloToDo y tiendas directas a la vez', () => {
  it('consulta las tiendas directas aunque SoloToDo tenga ofertas y une por tienda', async () => {
    mocks.solo.findProduct.mockResolvedValue(product)
    mocks.solo.offersFor.mockResolvedValue([
      offer('Falabella', 850000, 'solotodo'),
      offer('Paris', 900000, 'solotodo'),
      offer('Paris Marketplace', 950000, 'solotodo', { seller: 'SAMSUNG', marketplace: true }),
    ])
    mocks.falabella.search.mockResolvedValue([offer('Falabella', 870000, 'falabella')])
    mocks.retail.search.mockResolvedValue([
      offer('Hites', 800000, 'retail'),
      offer('Jumbo', 810000, 'retail'),
      offer('Santa Isabel', 820000, 'retail'),
    ])
    const result = await compare('Samsung Galaxy S26 256gb Black', 'phone')
    expect(mocks.falabella.search).toHaveBeenCalled()
    expect(mocks.retail.search).toHaveBeenCalled()
    expect(result.offers.map((item) => `${item.store}:${item.price}`)).toEqual([
      'Hites:800000', 'Jumbo:810000', 'Santa Isabel:820000', 'Falabella:850000', 'Paris:900000', 'Paris Marketplace:950000',
    ])
    expect(result.marketRef).toBe('solotodo:382346')
    expect(result.failed).toEqual([])
  })

  it('reemplaza la oferta de SoloToDo por la directa si es más barata', async () => {
    mocks.solo.findProduct.mockResolvedValue(product)
    mocks.solo.offersFor.mockResolvedValue([offer('Paris', 900000, 'solotodo')])
    mocks.retail.search.mockResolvedValue([offer('Paris', 880000, 'retail')])
    const result = await compare('Samsung Galaxy S26 256gb Black', 'phone')
    expect(result.offers).toMatchObject([{ store: 'Paris', price: 880000, source: 'retail' }])
  })

  it('sigue con las tiendas directas si SoloToDo falla', async () => {
    mocks.solo.findProduct.mockRejectedValue(new Error('sin red'))
    mocks.falabella.search.mockResolvedValue([offer('Falabella', 870000, 'falabella')])
    const result = await compare('Samsung Galaxy S26 256gb Black', 'phone')
    expect(result.offers.map((item) => item.store)).toEqual(['Falabella'])
    expect(result.failed).toContain('SoloTodo')
  })

  it('no consulta SoloToDo para tipos sin categoría y usa la búsqueda directa', async () => {
    mocks.solo.supports.mockReturnValue(false)
    mocks.retail.search.mockResolvedValue([offer('Hites', 25990, 'retail', { title: 'Zapatilla Running Mujer' })])
    const result = await compare('Zapatilla Running Mujer', 'shoes')
    expect(mocks.solo.findProduct).not.toHaveBeenCalled()
    expect(result.offers.map((item) => item.store)).toEqual(['Hites'])
  })

  it('con ref de SoloToDo consulta el producto aunque el tipo no tenga categoría', async () => {
    mocks.solo.supports.mockReturnValue(false)
    mocks.solo.offersFor.mockResolvedValue([offer('Falabella', 850000, 'solotodo')])
    mocks.falabella.search.mockResolvedValue([offer('Falabella', 870000, 'falabella')])
    const result = await compare('Samsung Galaxy S26 256gb Black', 'shoes', 'solotodo:382346')
    expect(mocks.solo.offersFor).toHaveBeenCalledWith(382346)
    expect(result.offers).toMatchObject([{ store: 'Falabella', price: 850000, source: 'solotodo' }])
    expect(result.marketRef).toBe('solotodo:382346')
  })
})
