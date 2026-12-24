// src/tests/market-db.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { loadState } from '../../server/db/state'
import { offersOf, recordOfferHistory, replaceOffers, saveReading } from '../../server/db/tracking'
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
    await addNotice(db, { itemId: null, kind: 'target_hit', title: 'Objetivo', body: '' })
    await addNotice(db, { itemId: null, kind: 'date_soon', title: 'Fecha', body: '' })
    expect((await pendingEmail(db)).map((entry) => entry.title)).toEqual(['Bajó', 'Objetivo', 'Fecha'])
  })
})

describe('ofertas', () => {
  it('la mejor oferta nunca es la tienda propia', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Galaxy', price: 999990, url: 'https://www.falabella.com/p/1' }))
    await replaceOffers(db, id, [
      offer('Falabella', 700000, 'https://www.falabella.com/p/1'),
      { ...offer('Lider', 799990, 'https://www.lider.cl/ip/1'), title: 'Galaxy', priceKind: 'card', priceLabel: 'Con tarjeta CMR', normalPrice: 899990 },
      { ...offer('Agotada', 500000, 'https://www.paris.cl/2'), available: false },
      offer('Paris', 899990, 'https://www.paris.cl/1'),
    ], [])
    const item = (await loadState(db)).items.find((entry) => entry.id === id)
    expect(item?.bestOffer).toEqual({
      store: 'Lider', price: 799990, url: 'https://www.lider.cl/ip/1',
      priceKind: 'card', priceLabel: 'Con tarjeta CMR', normalPrice: 899990, shipping: null,
    })
    expect((await offersOf(db, id)).find((entry) => entry.store === 'Lider')).toMatchObject({
      price_kind: 'card', price_label: 'Con tarjeta CMR',
    })
  })

  it('guarda el historial por tienda y muestra la bajada anterior', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Producto', price: 20000 }))
    await replaceOffers(db, id, [{ ...offer('Paris', 15000, 'https://paris.cl/1'), shipping: 2000 }], [])
    await recordOfferHistory(db, id, [{ ...offer('Paris', 15000, 'https://paris.cl/1'), shipping: 2000 }])
    await recordOfferHistory(db, id, [{ ...offer('Paris', 15000, 'https://paris.cl/1'), shipping: 2000 }])
    await replaceOffers(db, id, [{ ...offer('Paris', 12000, 'https://paris.cl/1'), shipping: 2000 }], [])
    await recordOfferHistory(db, id, [{ ...offer('Paris', 12000, 'https://paris.cl/1'), shipping: 2000 }])
    const row = (await offersOf(db, id))[0]
    expect(row).toMatchObject({ store: 'Paris', price: 12000, shipping: 2000, prev_price: 15000, min_price: 12000 })
    const count = await db.query<{ n: number }>('select count(*)::int as n from offer_history where item_id = $1', [id])
    expect(Number(count[0].n)).toBe(2)
  })

  it('persiste la condición de la lectura propia y limita etiquetas de ofertas', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Producto', price: 20000 }))
    await saveReading(db, id, {
      price: 15000, normalPrice: 20000, shipping: 0, available: true, image: '', specs: [], marketRef: '',
      priceKind: 'offer', priceLabel: 'Precio oferta', warning: 'Sin respuesta de: Multitiendas',
    })
    expect((await loadState(db)).items.find((entry) => entry.id === id)).toMatchObject({
      price: 15000, shipping: 0, priceKind: 'offer', priceLabel: 'Precio oferta', checkWarning: 'Sin respuesta de: Multitiendas',
    })
    await replaceOffers(db, id, [
      offer('Normal', 12000, 'https://example.com/1'),
      { ...offer('Etiqueta', 13000, 'https://example.com/2'), priceKind: 'card', priceLabel: 'x'.repeat(60) },
    ], [])
    const rows = await offersOf(db, id)
    expect(rows[0]).toMatchObject({ price_kind: 'unknown', price_label: '' })
    expect(rows[1].price_label).toHaveLength(40)
  })
})
