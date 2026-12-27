// src/tests/tracker-notices.test.ts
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

  it('guarda especificaciones y ofertas aunque la tienda bloquee la lectura', async () => {
    const id = await createItem('https://www.mercadolibre.cl/samsung-galaxy-s26-256gb-black/p/MLC65560106', 769990, 'Samsung Galaxy S26 256gb Black')
    market.compare.mockResolvedValue({
      offers: [offer('Lider', 769990, 'https://www.lider.cl/ip/Samsung-Galaxy-S26-256-GB-5G-Negro/1', 'Samsung Samsung Galaxy S26 256 GB 5G Negro')],
      scores: [0.9], marketRef: 'solotodo:382346', failed: [],
    })
    market.readProduct.mockResolvedValue(reading({
      price: null, source: 'slug', partial: true, store: 'Mercadolibre', brand: 'Samsung',
      marketRef: 'solotodo:382346',
      specs: [
        { label: 'Marca', value: 'Samsung' },
        { label: 'Modelo', value: 'Galaxy S26' },
        { label: 'Almacenamiento', value: '256 GB' },
      ],
    }))
    await runTracker(db, id)
    const item = await getItem(db, id)
    expect(item?.price).toBe(769990)
    expect(item?.marketRef).toBe('solotodo:382346')
    expect(item?.specs).toEqual(expect.arrayContaining([
      { label: 'Marca', value: 'Samsung' },
      { label: 'Modelo', value: 'Galaxy S26' },
      { label: 'Almacenamiento', value: '256 GB' },
    ]))
    expect(item?.checkWarning).toContain('precio referencial exacto en Lider')
    expect((await offersOf(db, id)).map((row) => row.store)).toEqual(['Lider'])
  })
})
