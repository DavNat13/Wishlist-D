// server/routes/items.ts
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { getDb } from '../db/client.js'
import { deleteItem, getItem, insertItem, isUuid, recordPrice, updateItem } from '../db/items.js'
import { loadState } from '../db/state.js'
import { assignCategory } from './categoryFromBody.js'
import { buildItem } from './itemFields.js'

export const itemsRouter = Router()

itemsRouter.post('/items', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const data = buildItem(body)
  if (!data.name) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const db = await getDb()
  const id = randomUUID()
  await db.tx(async (tx) => {
    data.categoryId = await assignCategory(tx, body, data.categoryId)
    data.boughtAt = data.bought ? new Date().toISOString() : null
    await insertItem(tx, id, data)
    await recordPrice(tx, id, data.price, data.store, 'manual')
  })
  res.json(await loadState(db))
})

itemsRouter.put('/items/:id', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const db = await getDb()
  const outcome = await db.tx(async (tx) => {
    const item = await getItem(tx, req.params.id)
    if (!item) return 'not_found'
    const patch = buildItem({ ...item, ...body })
    if (!patch.name) return 'name_required'
    patch.categoryId = await assignCategory(tx, body, patch.categoryId)
    patch.boughtAt = patch.bought ? item.boughtAt ?? new Date().toISOString() : null
    await updateItem(tx, item.id, patch)
    if (patch.price !== item.price) await recordPrice(tx, item.id, patch.price, patch.store, 'manual')
    return 'ok'
  })
  if (outcome !== 'ok') {
    res.status(outcome === 'not_found' ? 404 : 400).json({ error: outcome })
    return
  }
  res.json(await loadState(db))
})

itemsRouter.delete('/items/:id', async (req, res) => {
  const db = await getDb()
  if (!(await deleteItem(db, req.params.id))) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  res.json(await loadState(db))
})

itemsRouter.get('/items/:id/history', async (req, res) => {
  if (!isUuid(req.params.id)) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  const db = await getDb()
  const rows = await db.query<{ price: number; store: string; source: string; recorded_at: Date | string }>(
    'select price, store, source, recorded_at from price_history where item_id = $1 order by recorded_at, id',
    [req.params.id],
  )
  res.json(rows.map((row) => ({
    price: Number(row.price),
    store: row.store,
    source: row.source,
    recordedAt: new Date(row.recorded_at).toISOString(),
  })))
})
