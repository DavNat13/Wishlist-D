// src/tests/search-by-name.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Offer } from '../../server/market/types'

const compare = vi.hoisted(() => ({ searchAll: vi.fn() }))
const solo = vi.hoisted(() => ({ supports: vi.fn(() => true), findProduct: vi.fn(), offersFor: vi.fn() }))

vi.mock('../../server/market/compare.js', () => compare)
vi.mock('../../server/market/solotodo.js', () => solo)

const { searchByName } = await import('../../server/market/searchByName.js')
const { clearMarketCache } = await import('../../server/market/cache.js')

function offer(store: string, title: string, price: number): Offer {
  return {
    store, title, price, normalPrice: null, url: `https://${store}.cl/${encodeURIComponent(title)}`,
    image: `https://${store}.cl/img.jpg`, available: true, source: 'retail',
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  clearMarketCache()
})

describe('búsqueda por nombre', () => {
  it('ordena por coincidencia, tolera plurales y reporta fuentes fallidas', async () => {
    compare.searchAll.mockResolvedValue({
      offers: [offer('Paris', 'Zapatilla Urbana Hombre Converse', 14500), offer('Easy', 'Cafetera eléctrica', 29990)],
      failed: ['Sodimac'],
    })
    solo.findProduct.mockRejectedValue(new Error('timeout'))
    const result = await searchByName('zapatillas', 'shoes')
    expect(result.offers).toMatchObject([{ store: 'Paris', price: 14500, score: 1, image: 'https://Paris.cl/img.jpg' }])
    expect(result.failed).toEqual(['Sodimac', 'SoloTodo'])
  })

  it('incluye ofertas de SoloTodo y evita duplicados', async () => {
    compare.searchAll.mockResolvedValue({ offers: [offer('Falabella', 'Taladro Makita', 89990)], failed: [] })
    solo.findProduct.mockResolvedValue({ id: 7, score: 0.9 })
    solo.offersFor.mockResolvedValue([
      offer('Falabella', 'Taladro Makita', 89990),
      offer('Paris', 'Taladro Makita', 79990),
    ])
    const result = await searchByName('taladro makita', 'other')
    expect(result.offers.map((entry) => entry.store)).toEqual(['Paris', 'Falabella'])
    expect(result.failed).toEqual([])
  })

  it('reutiliza la caché para la misma búsqueda', async () => {
    compare.searchAll.mockResolvedValue({ offers: [offer('Easy', 'Taladro', 10000)], failed: [] })
    solo.supports.mockReturnValue(false)
    await searchByName('taladro', 'other')
    await searchByName('  Taladro ', 'other')
    expect(compare.searchAll).toHaveBeenCalledTimes(1)
  })
})
