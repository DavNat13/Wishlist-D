// src/tests/price-schema.test.ts
import { expect, it } from 'vitest'
import { openDb } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { migrate } from '../../server/db/migrations'
import { readTables, TABLES, writeTables } from '../../server/db/transfer'
import { buildItem } from '../../server/routes/itemFields'

it('migra precios y conserva las suscripciones al respaldar y restaurar', async () => {
  const db = await openDb('memory://')
  try {
    const columns = await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_name = 'items'")
    expect(columns.map((row) => row.column_name)).toEqual(expect.arrayContaining([
      'target_price', 'paid_price', 'saved_amount', 'price_kind', 'price_label', 'target_notified_at', 'check_warning',
    ]))
    expect(TABLES.at(-1)).toBe('push_subscriptions')
    await db.query("insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/1', 'key', 'auth')")
    const dump = await readTables(db)
    await writeTables(db, dump)
    expect(await db.query('select endpoint, failures from push_subscriptions')).toEqual([{ endpoint: 'https://push.example/1', failures: 0 }])
    await migrate(db)
    expect(await db.query('select version from schema_migrations order by version')).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((version) => ({ version })),
    )
    const indexes = await db.query<{ indexname: string }>("select indexname from pg_indexes")
    expect(indexes.map((row) => row.indexname)).toEqual(expect.arrayContaining([
      'items_tracking_due', 'notifications_unread', 'notifications_pending_email',
    ]))
  } finally {
    await db.close()
  }
}, 60000)

it('actualiza una base versión cuatro con datos existentes sin alterar los pasos históricos', async () => {
  const db = await openDb('memory://')
  try {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Existente', price: 12345 }))
    for (const column of ['target_price', 'paid_price', 'saved_amount', 'price_kind', 'price_label', 'target_notified_at', 'check_warning']) {
      await db.query(`alter table items drop column ${column}`)
    }
    await db.query('alter table offers drop column price_kind, drop column price_label, drop column shipping')
    await db.query('alter table items drop column shipping')
    await db.query('drop table offer_history')
    await db.query('alter table settings drop column last_weekly_at')
    await db.query('drop table push_subscriptions')
    for (const index of ['items_tracking_due', 'notifications_unread', 'notifications_pending_email']) await db.query(`drop index ${index}`)
    await db.query('delete from schema_migrations where version > 4')
    await migrate(db)
    expect(await db.query('select name, price, target_price, saved_amount, price_kind from items where id = $1', [id])).toEqual([
      { name: 'Existente', price: 12345, target_price: null, saved_amount: 0, price_kind: 'unknown' },
    ])
  } finally {
    await db.close()
  }
}, 60000)
