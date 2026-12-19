// src/tests/tracking.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { trackedItems } from '../../server/db/tracking'
import { buildItem } from '../../server/routes/itemFields'

const originalBatch = process.env.BOT_BATCH
let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
})

afterEach(async () => {
  await db.close()
  if (originalBatch === undefined) delete process.env.BOT_BATCH
  else process.env.BOT_BATCH = originalBatch
})

async function makeItem(name: string, favorite: boolean, checkedAt: Date | null): Promise<string> {
  const id = crypto.randomUUID()
  await insertItem(db, id, buildItem({ name, price: 10000, favorite }))
  if (checkedAt) await db.query('update items set checked_at = $2 where id = $1', [id, checkedAt])
  return id
}

describe('trackedItems', () => {
  it('con lote menor que favoritos devuelve todos los favoritos y ningún no favorito', async () => {
    process.env.BOT_BATCH = '2'
    const favorites = [
      await makeItem('Fav antiguo', true, new Date(Date.now() - 3 * 86400000)),
      await makeItem('Fav medio', true, new Date(Date.now() - 2 * 86400000)),
      await makeItem('Fav nuevo', true, null),
    ]
    const others = [
      await makeItem('Otro sin revisar', false, null),
      await makeItem('Otro antiguo', false, new Date(Date.now() - 4 * 86400000)),
      await makeItem('Otro nuevo', false, new Date(Date.now() - 3600000)),
    ]
    const rows = await trackedItems(db)
    const ids = new Set(rows.map((row) => row.id))
    expect(rows).toHaveLength(3)
    for (const id of favorites) expect(ids.has(id)).toBe(true)
    for (const id of others) expect(ids.has(id)).toBe(false)
  })

  it('completa el lote con el no favorito más antiguo y nulos primero', async () => {
    process.env.BOT_BATCH = '4'
    const favorites = [
      await makeItem('Fav 1', true, new Date(Date.now() - 3 * 86400000)),
      await makeItem('Fav 2', true, new Date(Date.now() - 2 * 86400000)),
      await makeItem('Fav 3', true, new Date(Date.now() - 86400000)),
    ]
    const never = await makeItem('Otro sin revisar', false, null)
    const old = await makeItem('Otro antiguo', false, new Date(Date.now() - 4 * 86400000))
    const recent = await makeItem('Otro nuevo', false, new Date(Date.now() - 3600000))
    const rows = await trackedItems(db)
    const ids = new Set(rows.map((row) => row.id))
    expect(rows).toHaveLength(4)
    for (const id of favorites) expect(ids.has(id)).toBe(true)
    expect(ids.has(never)).toBe(true)
    expect(ids.has(old)).toBe(false)
    expect(ids.has(recent)).toBe(false)
  })
})
