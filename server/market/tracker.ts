// server/market/tracker.ts
import type { Db } from '../db/client.js'
import { recordPrice } from '../db/items.js'
import { recordOfferHistory, replaceOffers, saveCheck, saveError, saveReading, trackedItems } from '../db/tracking.js'
import type { Reading, TrackedRow } from '../db/tracking.js'
import { money } from '../notify/format.js'
import { addNotice } from '../notify/notices.js'
import { notifyDates } from '../notify/reminders.js'
import { checkTarget } from '../notify/target.js'
import type { ProductType, Spec } from '../types.js'
import { compare, hostOf } from './compare.js'
import { contextFromParts } from './context.js'
import { readProduct } from './reader.js'
import type { Offer } from './types.js'

const BETTER_BY = 0.03

export interface RunSummary {
  checked: number
  changed: number
  failed: number
  notices: number
  warnings: number
}

interface Reference { store: string; price: number }
type OwnReading = Omit<Reading, 'warning'> & { error: string; referential?: Reference }

function mergeSpecs(current: Spec[], found: Spec[]): Spec[] {
  const labels = new Set(current.map((spec) => spec.label))
  return [...current, ...found.filter((spec) => !labels.has(spec.label))].slice(0, 30)
}

function otherOffer(item: TrackedRow, offers: Offer[]): Offer | undefined {
  return offers
    .filter((offer) => offer.available && offer.price > 0 && hostOf(offer.url) !== hostOf(item.url))
    .sort((a, b) => a.price - b.price)[0]
}

async function ownReading(item: TrackedRow, offers: Offer[]): Promise<OwnReading> {
  const own = offers.find((offer) => offer.price > 0 && hostOf(offer.url) === hostOf(item.url))
  const other = otherOffer(item, offers)
  if (!item.url) return { price: null, normalPrice: null, shipping: null, available: null, image: '', specs: [] as Spec[], marketRef: '', priceKind: 'unknown', priceLabel: '', error: '', referential: other ? { store: other.store, price: other.price } : undefined }
  try {
    const read = await readProduct(item.url, item.name)
    const trusted = read.source === 'tienda' ? read.price : null
    const price = trusted ?? own?.price ?? (read.partial ? null : read.price)
    const condition = trusted !== null || !own ? read : own
    return { price, normalPrice: trusted ? read.normalPrice : own?.normalPrice ?? read.normalPrice, shipping: read.shipping ?? own?.shipping ?? null, available: read.available, image: read.image, specs: read.specs, marketRef: read.marketRef, priceKind: condition.priceKind ?? 'unknown', priceLabel: condition.priceLabel ?? '', error: '', referential: !price && other ? { store: other.store, price: other.price } : undefined }
  } catch (error) {
    return { price: own?.price ?? null, normalPrice: own?.normalPrice ?? null, shipping: own?.shipping ?? null, available: own ? true : null, image: '', specs: [], marketRef: '', priceKind: own?.priceKind ?? 'unknown', priceLabel: own?.priceLabel ?? '', error: error instanceof Error ? error.message : 'error', referential: !own && other ? { store: other.store, price: other.price } : undefined }
  }
}

function itemContext(item: TrackedRow) {
  return contextFromParts({ name: item.name, url: item.url, store: item.store, specs: (item.specs ?? []) as Spec[] })
}

async function checkItem(db: Db, item: TrackedRow, summary: RunSummary): Promise<void> {
  const context = itemContext(item)
  const comparison = await compare(item.name, item.product_type as ProductType, item.market_ref, context).catch(() => ({ offers: [], scores: [], marketRef: '', failed: ['comparador'] }))
  const offers = comparison.offers
  const failed = comparison.failed
  if (offers.length || !failed.length) await replaceOffers(db, item.id, offers, comparison.scores)
  if (offers.length) await recordOfferHistory(db, item.id, offers).catch(() => undefined)
  const reading = await ownReading(item, offers)
  const price = reading.price
  if (!price) {
    const reference = reading.referential
    const known = item.price > 0
    if (!reference && !known) throw new Error(['sin_precio', ...failed, reading.error].filter(Boolean).join(': ').slice(0, 200))
    const detail = reference
      ? `No se pudo leer tu tienda; precio referencial exacto en ${reference.store}: ${money(reference.price)}`
      : 'No se pudo comprobar el precio esta vez; se conserva el último conocido'
    const warning = [failed.length ? `Sin respuesta de: ${failed.join(', ')}` : '', detail].filter(Boolean).join('. ')
    await saveCheck(db, item.id, warning, reading.marketRef || comparison.marketRef || '', {
      specs: mergeSpecs(item.specs, reading.specs), image: reading.image, available: reading.available,
    })
    summary.warnings += 1
    return
  }
  const warning = [failed.length ? `Sin respuesta de: ${failed.join(', ')}` : '', reading.error ? 'Falló la lectura de la tienda propia' : ''].filter(Boolean).join('. ')
  await saveReading(db, item.id, {
    price: reading.price,
    normalPrice: reading.normalPrice,
    shipping: reading.shipping,
    available: reading.available,
    image: reading.image,
    specs: mergeSpecs(item.specs, reading.specs),
    marketRef: reading.marketRef || comparison.marketRef || '',
    priceKind: reading.priceKind,
    priceLabel: reading.priceLabel,
    warning,
  })
  if (warning) summary.warnings += 1
  const best = otherOffer(item, offers)
  const targetBest = best ? { store: best.store, price: best.price, url: best.url } : null
  if (await checkTarget(db, item, price, targetBest)) summary.notices += 1
  if (price !== item.price) {
    summary.changed += 1
    await recordPrice(db, item.id, price, hostOf(item.url), 'bot')
    const known = item.price > 0
    const drop = known && price < item.price
    const diff = Math.abs(item.price - price)
    const title = known ? `${item.name.slice(0, 80)} ${drop ? 'bajó' : 'subió'} a ${money(price)}` : `${item.name.slice(0, 80)}: precio inicial ${money(price)}`
    const body = known ? `Antes ${money(item.price)} (${drop ? '-' : '+'}${money(diff)}, ${Math.round((diff / item.price) * 100)}%).` : `Antes no tenía precio registrado y ahora está a ${money(price)}.`
    if (await addNotice(db, { itemId: item.id, kind: drop ? 'price_drop' : 'price_rise', title, body, url: item.url }, 1)) summary.notices += 1
  }
  if (item.available === false && reading.available === true) {
    if (await addNotice(db, { itemId: item.id, kind: 'back_in_stock', title: `${item.name.slice(0, 80)} volvió a tener stock`, body: '', url: item.url })) summary.notices += 1
  }
  const reference = price ?? item.price
  if (best && reference && best.price < reference * (1 - BETTER_BY)) {
    const saved = reference - best.price
    if (await addNotice(db, {
      itemId: item.id,
      kind: 'better_offer',
      title: `${item.name.slice(0, 70)}: ${money(best.price)} en ${best.store}`,
      body: `Ahorras ${money(saved)} frente a tu precio actual de ${money(reference)}.`,
      url: best.url,
    })) summary.notices += 1
  }
}

export async function runTracker(
  db: Db,
  onlyId?: string,
  log: (line: string) => void = () => undefined,
  progress: (done: number, total: number) => void = () => undefined,
): Promise<RunSummary> {
  const summary: RunSummary = { checked: 0, changed: 0, failed: 0, notices: 0, warnings: 0 }
  if (!onlyId) summary.notices += await notifyDates(db).catch(() => 0)
  const items = await trackedItems(db, onlyId)
  progress(0, items.length)
  for (const item of items) {
    summary.checked += 1
    try {
      await checkItem(db, item, summary)
      log(`ok    ${item.name.slice(0, 60)}`)
    } catch (error) {
      summary.failed += 1
      const message = error instanceof Error ? error.message : 'error'
      await saveError(db, item.id, message)
      log(`error ${item.name.slice(0, 60)}: ${message}`)
    }
    progress(summary.checked, items.length)
  }
  return summary
}
