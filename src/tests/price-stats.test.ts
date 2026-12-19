// src/tests/price-stats.test.ts
import { expect, it } from 'vitest'
import { openDb } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { loadState } from '../../server/db/state'
import { buildItem } from '../../server/routes/itemFields'

it('limita estadísticas y tienda mínima a noventa días y devuelve null sin muestras', async () => {
  const db = await openDb('memory://')
  try {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Historial', price: 30000 }))
    expect((await loadState(db)).items[0].priceStats).toBeNull()
    await db.query(`insert into price_history (item_id, price, store, recorded_at) values
      ($1, 1000, 'Antigua', now() - interval '91 days'),
      ($1, 20000, 'Anterior', now() - interval '3 days'),
      ($1, 20000, 'Reciente', now() - interval '1 day'),
      ($1, 30000, 'Actual', now())`, [id])
    expect((await loadState(db)).items[0].priceStats).toEqual({
      min: 20000, max: 30000, avg: 23333, samples: 3, minStore: 'Reciente',
    })
  } finally {
    await db.close()
  }
}, 60000)
