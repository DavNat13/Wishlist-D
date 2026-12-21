// src/tests/tracker.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { offersOf } from '../../server/db/tracking'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'

const market = vi.hoisted(() => ({ compare: vi.fn(), readProduct: vi.fn() }))

vi.mock('../../server/market/compare', () => ({
  compare: market.compare,
  hostOf: (url: string) => {
    try {
      return new URL(url).hostname.replace(/^(www\d?|simple)\./, '')
    } catch {
      return ''
    }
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

afterEach(async () => {
  await db.close()
})

function offer(store: string, price: number, url: string) {
  return { store, title: 'Galaxy S25', price, normalPrice: null, url, image: '', available: true, source: 'falabella' as const }
}

async function createItem(url: string) {
  const id = crypto.randomUUID()
  await insertItem(db, id, buildItem({ name: 'Galaxy S25', price: 0, url, productType: 'phone' }))
  return id
}

describe('runTracker', () => {
  it('conserva las ofertas aunque falle la lectura del precio propio', async () => {
    const id = await createItem('https://www.paris.cl/p/1')
    market.compare.mockResolvedValue({
      offers: [offer('Falabella', 799990, 'https://www.falabella.com/p/1')],
      scores: [0.9],
      marketRef: '',
      failed: [],
    })
    market.readProduct.mockRejectedValue(new Error('blocked'))
    const summary = await runTracker(db, id)
    expect(summary.failed).toBe(1)
    expect((await offersOf(db, id)).map((row) => row.store)).toEqual(['Falabella'])
  })

  it('no borra ofertas previas si todas las fuentes fallan', async () => {
    const id = await createItem('https://www.paris.cl/p/2')
    market.compare.mockResolvedValueOnce({
      offers: [offer('Falabella', 799990, 'https://www.falabella.com/p/2')],
      scores: [0.9],
      marketRef: '',
      failed: [],
    })
    market.readProduct.mockRejectedValue(new Error('blocked'))
    await runTracker(db, id)
    market.compare.mockResolvedValueOnce({ offers: [], scores: [], marketRef: '', failed: ['Falabella', 'Multitiendas'] })
    await runTracker(db, id)
    expect((await offersOf(db, id)).map((row) => row.store)).toEqual(['Falabella'])
  })
})
