// src/tests/target.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { checkTarget } from '../../server/notify/target'
import { listNotices } from '../../server/notify/notices'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'

interface TargetRow {
  id: string
  name: string
  url: string
  price: number
  target_price: number | null
  target_notified_at: Date | string | null
}

let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
  await importState(db, createSeed())
})

afterEach(async () => {
  await db.close()
})

async function makeItem(price: number, targetPrice: number | null): Promise<TargetRow> {
  const id = crypto.randomUUID()
  await insertItem(db, id, buildItem({
    name: 'Audífonos', price, targetPrice, url: 'https://own.cl/audifonos',
  }))
  const [row] = await db.query<TargetRow>(
    'select id, name, url, price, target_price, target_notified_at from items where id = $1', [id],
  )
  return row
}

async function notifiedAt(id: string): Promise<unknown> {
  const [row] = await db.query<{ target_notified_at: unknown }>(
    'select target_notified_at from items where id = $1', [id],
  )
  return row.target_notified_at
}

describe('aviso de precio objetivo', () => {
  it('avisa una sola vez por episodio al alcanzar el objetivo propio', async () => {
    const item = await makeItem(25000, 25000)
    expect(await checkTarget(db, item, 25000, null)).toBe(true)
    expect(await notifiedAt(item.id)).not.toBeNull()
    const { notices } = await listNotices(db)
    expect(notices.filter((notice) => notice.kind === 'target_hit')).toHaveLength(1)
    expect(notices[0].title).toContain('$25.000')
    expect(notices[0].url).toBe(item.url)
    expect(await checkTarget(db, { ...item, target_notified_at: new Date().toISOString() }, 25000, null)).toBe(false)
    expect((await listNotices(db)).notices.filter((notice) => notice.title === notices[0].title)).toHaveLength(1)
  })

  it('limpia la marca cuando el precio sube y vuelve a avisar en una nueva bajada', async () => {
    const item = await makeItem(24000, 25000)
    expect(await checkTarget(db, item, 24000, null)).toBe(true)
    expect(await checkTarget(db, { ...item, target_notified_at: new Date().toISOString() }, 26000, null)).toBe(false)
    expect(await notifiedAt(item.id)).toBeNull()
    await db.query(`update notifications set created_at = now() - interval '2 days' where item_id = $1`, [item.id])
    expect(await checkTarget(db, { ...item, target_notified_at: null }, 23000, null)).toBe(true)
    expect(await notifiedAt(item.id)).not.toBeNull()
    expect((await listNotices(db)).notices.filter((notice) => notice.kind === 'target_hit')).toHaveLength(2)
  })

  it('usa la mejor oferta de otra tienda y enlaza esa oferta', async () => {
    const item = await makeItem(30000, 23000)
    const best = { store: 'París', price: 22000, url: 'https://paris.cl/audifonos' }
    expect(await checkTarget(db, item, 30000, best)).toBe(true)
    const notice = (await listNotices(db)).notices.find((entry) => entry.kind === 'target_hit')
    expect(notice).toMatchObject({ url: best.url })
    expect(notice?.body).toContain('París')
    expect(notice?.body).toContain('$22.000')
  })

  it('no avisa si el ítem no tiene objetivo', async () => {
    const item = await makeItem(10000, null)
    expect(await checkTarget(db, item, 10000, null)).toBe(false)
    expect((await listNotices(db)).notices.filter((notice) => notice.kind === 'target_hit')).toHaveLength(0)
  })
})
