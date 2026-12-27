// src/tests/tracker-notices.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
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

describe('runTracker avisos', () => {
  it('avisa precio inicial sin Infinity cuando el artículo partió en 0', async () => {
    const id = await createItem('https://www.paris.cl/p/8', 0)
    market.compare.mockResolvedValue(emptyCompare())
    market.readProduct.mockResolvedValue(reading({ price: 750000 }))
    await runTracker(db, id)
    const notices = await db.query<{ title: string; body: string }>('select title, body from notifications where item_id = $1', [id])
    expect(notices).toHaveLength(1)
    expect(notices[0].title).toContain('precio inicial')
    expect(notices[0].body).not.toContain('Infinity')
    expect(notices[0].body).not.toContain('NaN')
  })

  it('elige la oferta externa más barata aunque las ofertas vengan desordenadas', async () => {
    const id = await createItem('https://www.paris.cl/p/9', 800000)
    market.compare.mockResolvedValue({
      offers: [
        offer('Falabella', 790000, 'https://www.falabella.com/p/9'),
        offer('Ripley', 700000, 'https://www.ripley.cl/p/9'),
      ],
      scores: [0.9, 0.95], marketRef: '', failed: [],
    })
    market.readProduct.mockResolvedValue(reading({ price: 900000 }))
    await runTracker(db, id)
    const notices = await db.query<{ kind: string; title: string }>('select kind, title from notifications where item_id = $1', [id])
    const better = notices.find((notice) => notice.kind === 'better_offer')
    expect(better?.title).toContain('Ripley')
    expect(better?.title).toContain('700.000')
  })
})
