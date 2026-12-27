// server/db/tracking.ts
import type { Offer } from '../market/types.js'
import type { PriceKind, Spec } from '../types.js'
import type { Db } from './client.js'

export interface TrackedRow {
  id: string
  name: string
  url: string
  store: string
  price: number
  shipping: number | null
  available: boolean | null
  image: string
  specs: Spec[]
  product_type: string
  market_ref: string
  target_price: number | null
  target_notified_at: Date | string | null
}

export async function markTargetNotified(db: Db, id: string, when: Date | null): Promise<void> {
  await db.query('update items set target_notified_at = $2 where id = $1', [id, when])
}

export async function trackedItems(db: Db, onlyId?: string): Promise<TrackedRow[]> {
  if (onlyId) return db.query<TrackedRow>('select * from items where id = $1', [onlyId])
  const limit = Math.max(1, Number(process.env.BOT_BATCH ?? 60))
  const favorites = await db.query<TrackedRow>(
    'select * from items where tracking and not bought and favorite order by checked_at asc nulls first',
  )
  const rest = limit - favorites.length
  if (rest <= 0) return favorites
  const others = await db.query<TrackedRow>(
    `select * from items where tracking and not bought and not favorite
     order by checked_at asc nulls first limit $1`,
    [rest],
  )
  return [...favorites, ...others]
}

export interface Reading {
  priceKind: PriceKind
  priceLabel: string
  price: number | null
  normalPrice: number | null
  shipping: number | null
  available: boolean | null
  image: string
  specs: Spec[]
  marketRef: string
  warning: string
}

export async function saveReading(db: Db, id: string, reading: Reading): Promise<void> {
  await db.query(
    `update items set price = coalesce($2, price), normal_price = $3, available = coalesce($4, available),
       image = case when image = '' then $5 else image end, specs = $6::jsonb,
       market_ref = case when $7 = '' then market_ref else $7 end, checked_at = now(), check_error = '',
       price_kind = $8, price_label = $9, check_warning = $10, shipping = coalesce($11, shipping)
     where id = $1`,
    [id, reading.price, reading.normalPrice, reading.available, reading.image, JSON.stringify(reading.specs), reading.marketRef, reading.priceKind, reading.priceLabel, (reading.warning ?? '').slice(0, 200), reading.shipping],
  )
}

export async function saveError(db: Db, id: string, message: string): Promise<void> {
  await db.query('update items set checked_at = now(), check_error = $2 where id = $1', [id, message.slice(0, 200)])
}

export async function saveCheck(
  db: Db, id: string, warning: string, marketRef: string,
  extra: { specs?: Spec[]; image?: string; available?: boolean | null } = {},
): Promise<void> {
  await db.query(
    `update items set checked_at = now(), check_error = '', check_warning = $2,
       market_ref = case when $3 = '' then market_ref else $3 end,
       specs = coalesce($4::jsonb, specs),
       image = case when image = '' then $5 else image end,
       available = coalesce($6, available)
     where id = $1`,
    [id, warning.slice(0, 200), marketRef, extra.specs ? JSON.stringify(extra.specs) : null, extra.image ?? '', extra.available ?? null],
  )
}

export async function replaceOffers(db: Db, itemId: string, offers: Offer[], scores: number[]): Promise<void> {
  await db.tx(async (tx) => {
    await tx.query('delete from offers where item_id = $1', [itemId])
    for (const [index, offer] of offers.entries()) {
      await tx.query(
        `insert into offers (item_id, store, title, price, normal_price, shipping, url, image, source, score, available, seller, marketplace, price_kind, price_label)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) on conflict (item_id, url) do nothing`,
        [itemId, offer.store, offer.title.slice(0, 200), offer.price, offer.normalPrice, offer.shipping ?? null, offer.url, offer.image, offer.source, scores[index] ?? 0, offer.available, (offer.seller ?? '').slice(0, 80), offer.marketplace ?? false, offer.priceKind ?? 'unknown', (offer.priceLabel ?? '').slice(0, 40)],
      )
    }
  })
}

export async function recordOfferHistory(db: Db, itemId: string, offers: Offer[]): Promise<void> {
  const latest = await db.query<{ url: string; price: number; shipping: number | null }>(
    `select distinct on (url) url, price, shipping from offer_history
     where item_id = $1 order by url, recorded_at desc, id desc`,
    [itemId],
  )
  const last = new Map(latest.map((row) => [row.url, { price: Number(row.price), shipping: row.shipping == null ? null : Number(row.shipping) }]))
  for (const offer of offers) {
    const shipping = offer.shipping ?? null
    const previous = last.get(offer.url)
    if (previous && previous.price === offer.price && previous.shipping === shipping) continue
    await db.query(
      'insert into offer_history (item_id, store, url, price, shipping) values ($1, $2, $3, $4, $5)',
      [itemId, offer.store, offer.url, offer.price, shipping],
    )
  }
}

export interface OfferRow {
  price_kind: PriceKind
  price_label: string
  store: string
  title: string
  price: number
  normal_price: number | null
  shipping: number | null
  url: string
  image: string
  source: string
  score: number
  seller: string
  marketplace: boolean
  seen_at: Date | string
  prev_price?: number | null
  min_price?: number | null
}

export async function offersOf(db: Db, itemId: string): Promise<OfferRow[]> {
  return db.query<OfferRow>(
    `select o.*,
       (select oh.price from offer_history oh
        where oh.item_id = o.item_id and oh.url = o.url and oh.price <> o.price
        order by oh.recorded_at desc, oh.id desc limit 1) as prev_price,
       (select min(oh.price)::int from offer_history oh
        where oh.item_id = o.item_id and oh.url = o.url and oh.recorded_at > now() - interval '90 days') as min_price
     from offers o where o.item_id = $1
     order by (o.price + coalesce(o.shipping, 0)) asc, o.price asc limit 30`,
    [itemId],
  )
}
