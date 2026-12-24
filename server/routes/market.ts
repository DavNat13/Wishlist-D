// server/routes/market.ts
import { Router } from 'express'
import type { Request, Response } from 'express'
import { getDb } from '../db/client.js'
import { getItem, isUuid } from '../db/items.js'
import { loadState } from '../db/state.js'
import { offersOf } from '../db/tracking.js'
import { contextFromParts } from '../market/context.js'
import { MATCH_THRESHOLD, similarity } from '../market/match.js'
import { refreshStatus, startRefreshAll } from '../market/refreshAll.js'
import { runTracker } from '../market/tracker.js'
import { listNotices, markRead } from '../notify/notices.js'

export const marketRouter = Router()
const running = new Set<string>()

marketRouter.get('/items/:id/offers', async (req, res) => {
  if (!isUuid(req.params.id)) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  const db = await getDb()
  const item = await getItem(db, req.params.id)
  if (!item) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  const context = contextFromParts({ name: item.name, url: item.url, store: item.store, specs: item.specs })
  const rows = (await offersOf(db, req.params.id))
    .filter((row) => similarity(item.name, row.title, context) >= MATCH_THRESHOLD)
  res.json(rows.map((row) => ({
    store: row.store,
    title: row.title,
    price: Number(row.price),
    normalPrice: row.normal_price === null ? null : Number(row.normal_price),
    shipping: row.shipping == null ? null : Number(row.shipping),
    priceKind: row.price_kind,
    priceLabel: row.price_label,
    url: row.url,
    image: row.image,
    source: row.source,
    score: Number(row.score),
    seller: row.seller,
    marketplace: row.marketplace,
    seenAt: new Date(row.seen_at).toISOString(),
    previousPrice: row.prev_price == null ? null : Number(row.prev_price),
    minPrice90: row.min_price == null ? null : Number(row.min_price),
  })))
})

async function runOne(id: string) {
  const db = await getDb()
  const item = await getItem(db, id)
  if (!item) return { error: 'not_found' as const }
  if (running.has(item.id)) return { error: 'already_running' as const }
  running.add(item.id)
  try {
    const summary = await runTracker(db, item.id)
    return { summary, state: await loadState(db) }
  } finally {
    running.delete(item.id)
  }
}

async function sendRun(req: Request, res: Response) {
  const result = await runOne(String(req.params.id))
  if ('error' in result) {
    res.status(result.error === 'not_found' ? 404 : 409).json({ error: result.error })
    return
  }
  res.json(result)
}

marketRouter.post('/items/:id/refresh', sendRun)
marketRouter.post('/items/:id/compare', sendRun)

marketRouter.get('/notifications', async (_req, res) => {
  res.json(await listNotices(await getDb()))
})

marketRouter.post('/notifications/read', async (req, res) => {
  const raw: unknown = req.body?.ids
  const ids = raw === 'all' ? 'all' : Array.isArray(raw) ? raw.map(Number).filter(Number.isInteger) : []
  const db = await getDb()
  await markRead(db, ids)
  res.json(await listNotices(db))
})

marketRouter.get('/refresh-all', (_req, res) => {
  res.json(refreshStatus())
})

marketRouter.post('/refresh-all', async (_req, res) => {
  const started = startRefreshAll(await getDb())
  res.status(started ? 202 : 409).json(refreshStatus())
})
