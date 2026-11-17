// src/tests/market-db.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { loadState } from '../../server/db/state'
import { replaceOffers } from '../../server/db/tracking'
import type { Offer } from '../../server/market/types'
import { addNotice, listNotices, markRead, pendingEmail } from '../../server/notify/notices'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'

let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
  await importState(db, createSeed())
})

afterEach(async () => {
  await db.close()
})

function offer(store: string, price: number, url: string): Offer {
  return { store, title: store, price, normalPrice: null, url, image: '', available: true, source: 'solotodo' }
}

describe('avisos', () => {
  it('no repite el mismo aviso y cuenta los no leídos', async () => {
    const notice = { itemId: null, kind: 'price_drop' as const, title: 'Bajó', body: 'x' }
    expect(await addNotice(db, notice)).toBe(true)
    expect(await addNotice(db, notice)).toBe(false)
    await addNotice(db, { ...notice, title: 'Otro' })
    expect((await listNotices(db)).unread).toBe(2)
    await markRead(db, 'all')
    const after = await listNotices(db)
    expect(after.unread).toBe(0)
    expect(after.notices.every((entry) => entry.read)).toBe(true)
  })

  it('solo manda por correo las novedades importantes', async () => {
    await addNotice(db, { itemId: null, kind: 'price_drop', title: 'Bajó', body: '' })
    await addNotice(db, { itemId: null, kind: 'price_rise', title: 'Subió', body: '' })
    expect((await pendingEmail(db)).map((entry) => entry.title)).toEqual(['Bajó'])
  })
})

describe('ofertas', () => {
  it('la mejor oferta nunca es la tienda propia', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Galaxy', price: 999990, url: 'https://www.falabella.com/p/1' }))
    await replaceOffers(db, id, [
      offer('Falabella', 700000, 'https://www.falabella.com/p/1'),
      offer('Lider', 799990, 'https://www.lider.cl/ip/1'),
      offer('Paris', 899990, 'https://www.paris.cl/1'),
    ], [])
    const item = (await loadState(db)).items.find((entry) => entry.id === id)
    expect(item?.bestOffer).toEqual({ store: 'Lider', price: 799990, url: 'https://www.lider.cl/ip/1' })
  })
})
