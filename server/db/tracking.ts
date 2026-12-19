// server/db/tracking.ts
import type { Offer } from '../market/types.js'
import type { PriceKind, Spec } from '../types.js'
import type { Db } from './client.js'

export interface TrackedRow {
  id: string
  name: string
  url: string
  price: number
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
  available: boolean | null
  image: string
  specs: Spec[]
  marketRef: string
  warning: string
}

export async function saveReading(db: Db, id: string, reading: Reading): Promise<void> {
  await db.query(
    `update items set
       price = coalesce($2, price),
       normal_price = $3,
       available = coalesce($4, available),
       image = case when image = '' then $5 else image end,
       specs = $6::jsonb,
       market_ref = case when $7 = '' then market_ref else $7 end,
       checked_at = now(),
       check_error = '',
       price_kind = $8,
       price_label = $9,
       check_warning = $10
     where id = $1`,
    [id, reading.price, reading.normalPrice, reading.available, reading.image, JSON.stringify(reading.specs), reading.marketRef, reading.priceKind, reading.priceLabel, (reading.warning ?? '').slice(0, 200)],
  )
}

export async function saveError(db: Db, id: string, message: string): Promise<void> {
  await db.query('update items set checked_at = now(), check_error = $2 where id = $1', [id, message.slice(0, 200)])
}

export async function replaceOffers(db: Db, itemId: string, offers: Offer[], scores: number[]): Promise<void> {
  await db.tx(async (tx) => {
    await tx.query('delete from offers where item_id = $1', [itemId])
    for (const [index, offer] of offers.entries()) {
      await tx.query(
        `insert into offers (item_id, store, title, price, normal_price, url, image, source, score, available, seller, marketplace, price_kind, price_label)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) on conflict (item_id, url) do nothing`,
        [itemId, offer.store, offer.title.slice(0, 200), offer.price, offer.normalPrice, offer.url, offer.image, offer.source, scores[index] ?? 0, offer.available, (offer.seller ?? '').slice(0, 80), offer.marketplace ?? false, offer.priceKind ?? 'unknown', (offer.priceLabel ?? '').slice(0, 40)],
      )
    }
  })
}

export interface OfferRow {
  price_kind: PriceKind
  price_label: string
  store: string
  title: string
  price: number
  normal_price: number | null
  url: string
  image: string
  source: string
  score: number
  seller: string
  marketplace: boolean
  seen_at: Date | string
}

export async function offersOf(db: Db, itemId: string): Promise<OfferRow[]> {
  return db.query<OfferRow>('select * from offers where item_id = $1 order by price asc limit 30', [itemId])
}
