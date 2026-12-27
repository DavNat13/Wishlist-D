// src/tests/tracker.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { getItem, insertItem } from '../../server/db/items'
import { offersOf } from '../../server/db/tracking'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'

const market = vi.hoisted(() => ({ compare: vi.fn(), readProduct: vi.fn() }))

vi.mock('../../server/market/compare', () => ({
  compare: market.compare,
  hostOf: (url: string) => {
    try { return new URL(url).hostname.replace(/^(www\d?|simple)\./, '') } catch { return '' }
  },
}))
vi.mock('../../server/market/reader', () => ({ readProduct: market.readProduct }))

const { runTracker } = await import('../../server/market/tracker')

let db: Db

beforeEach(async () => {
  market.compare.mockReset()
  market.readProduct.mockReset()
  db = await openDb('memory://')
  await importState(db, { ...createSeed(), items: [] })
})

afterEach(async () => { await db.close() })

function offer(store: string, price: number, url: string, title = 'Galaxy S25') {
  return { store, title, price, normalPrice: null, url, image: '', available: true, source: 'falabella' as const }
}

function reading(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Galaxy S25', price: 750000, normalPrice: null, shipping: null, available: true, image: '',
    specs: [], marketRef: '', priceKind: 'normal', priceLabel: 'Precio normal', source: 'tienda',
    store: 'Paris', currency: 'CLP', sizeSystem: 'none', productType: 'phone', partial: false, ...overrides,
  }
}

async function createItem(url: string, price = 0, name = 'Galaxy S25') {
  const id = crypto.randomUUID()
  await insertItem(db, id, buildItem({ name, price, url, productType: 'phone' }))
  return id
}
const emptyCompare = () => ({ offers: [], scores: [], marketRef: '', failed: ['Falabella'] })

describe('runTracker', () => {
  it('usa precio referencial exacto y advierte si falla la lectura propia', async () => {
    const id = await createItem('https://www.paris.cl/p/1')
    market.compare.mockResolvedValue({
      offers: [offer('Falabella', 799990, 'https://www.falabella.com/p/1')],
      scores: [0.9], marketRef: '', failed: [],
    })
    market.readProduct.mockRejectedValue(new Error('blocked'))
    const summary = await runTracker(db, id)
    expect(summary.failed).toBe(0)
    expect(summary.warnings).toBe(1)
    const item = await getItem(db, id)
    expect(item?.checkWarning).toContain('precio referencial exacto en Falabella')
    expect(item?.checkWarning).toContain('799.990')
    expect(item?.price).toBe(0)
    expect((await offersOf(db, id)).map((row) => row.store)).toEqual(['Falabella'])
  })

  it('prefiere el precio directo de la tienda y actualiza el historial', async () => {
    const id = await createItem('https://www.paris.cl/p/3', 800000)
    market.compare.mockResolvedValue({
      offers: [offer('Falabella', 700000, 'https://www.falabella.com/p/3')],
      scores: [0.9], marketRef: '', failed: [],
    })
    market.readProduct.mockResolvedValue(reading())
    const summary = await runTracker(db, id)
    expect(summary).toMatchObject({ failed: 0, warnings: 0, changed: 1 })
    const item = await getItem(db, id)
    expect(item?.price).toBe(750000)
    expect(item?.checkWarning).toBe('')
    const history = await db.query<{ n: number }>('select count(*)::int as n from price_history where item_id = $1', [id])
    expect(Number(history[0].n)).toBe(1)
  })

  it('usa la oferta exacta de la tienda propia antes que otra tienda', async () => {
    const id = await createItem('https://www.paris.cl/p/4', 800000)
    market.compare.mockResolvedValue({
      offers: [
        offer('Falabella', 700000, 'https://www.falabella.com/p/4'),
        offer('Paris', 760000, 'https://www.paris.cl/p/4'),
      ],
      scores: [0.9, 1], marketRef: '', failed: [],
    })
    market.readProduct.mockResolvedValue(reading({ price: null, source: 'slug', partial: true }))
    const summary = await runTracker(db, id)
    expect(summary).toMatchObject({ failed: 0, warnings: 0, changed: 1 })
    expect((await getItem(db, id))?.price).toBe(760000)
  })

  it('conserva el último precio conocido con advertencia si no hay referencial', async () => {
    const id = await createItem('https://www.paris.cl/p/5', 500000)
    market.compare.mockResolvedValue(emptyCompare())
    market.readProduct.mockRejectedValue(new Error('blocked'))
    const summary = await runTracker(db, id)
    expect(summary).toMatchObject({ failed: 0, warnings: 1, changed: 0 })
    const item = await getItem(db, id)
    expect(item?.price).toBe(500000)
    expect(item?.checkWarning).toContain('último conocido')
    expect(item?.checkError).toBe('')
  })

  it('no falla con sin_precio si hay precio previo', async () => {
    const id = await createItem('https://www.paris.cl/p/6', 400000)
    market.compare.mockResolvedValue({
      offers: [offer('Falabella', 799990, 'https://www.falabella.com/p/6')],
      scores: [0.9], marketRef: '', failed: [],
    })
    market.readProduct.mockRejectedValue(new Error('blocked'))
    const summary = await runTracker(db, id)
    expect(summary.failed).toBe(0)
    expect((await getItem(db, id))?.price).toBe(400000)
  })

  it('marca sin_precio solo cuando no hay oferta ni precio previo', async () => {
    const id = await createItem('https://www.paris.cl/p/7', 0)
    market.compare.mockResolvedValue(emptyCompare())
    market.readProduct.mockRejectedValue(new Error('blocked'))
    const summary = await runTracker(db, id)
    expect(summary).toMatchObject({ failed: 1, warnings: 0 })
    const item = await getItem(db, id)
    expect(item?.checkError).toContain('sin_precio')
    expect(item?.price).toBe(0)
  })

  it('no borra ofertas previas si todas las fuentes fallan', async () => {
    const id = await createItem('https://www.paris.cl/p/2')
    market.compare.mockResolvedValueOnce({
      offers: [offer('Falabella', 799990, 'https://www.falabella.com/p/2')],
      scores: [0.9], marketRef: '', failed: [],
    })
    market.readProduct.mockRejectedValue(new Error('blocked'))
    await runTracker(db, id)
    market.compare.mockResolvedValueOnce({ offers: [], scores: [], marketRef: '', failed: ['Falabella', 'Multitiendas'] })
    await runTracker(db, id)
    expect((await offersOf(db, id)).map((row) => row.store)).toEqual(['Falabella'])
  })
})
