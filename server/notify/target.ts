// server/notify/target.ts
import type { Db } from '../db/client.js'
import { markTargetNotified } from '../db/tracking.js'
import { money } from './format.js'
import { addNotice } from './notices.js'

export interface TargetOffer { store: string; price: number; url: string }

export async function checkTarget(db: Db, item: {
  id: string; name: string; url: string; price: number; target_price: number | null
  target_notified_at: Date | string | null
}, ownPrice: number | null, best: TargetOffer | null): Promise<boolean> {
  const target = Number(item.target_price ?? 0)
  if (!target) return false
  const candidates = [ownPrice ?? item.price, best?.price].filter((v): v is number => typeof v === 'number' && v > 0)
  if (!candidates.length) return false
  const effective = Math.min(...candidates)
  if (effective > target) {
    if (item.target_notified_at) await markTargetNotified(db, item.id, null)
    return false
  }
  if (item.target_notified_at) return false
  const viaOffer = Boolean(best && best.price === effective && best.price < (ownPrice ?? item.price))
  const added = await addNotice(db, {
    itemId: item.id,
    kind: 'target_hit',
    title: `${item.name.slice(0, 70)} alcanzó tu precio objetivo de ${money(target)}`,
    body: viaOffer
      ? `${best?.store} lo tiene a ${money(effective)}.`
      : `Precio actual ${money(effective)}.`,
    url: viaOffer ? best?.url ?? item.url : item.url,
  }, 1)
  await markTargetNotified(db, item.id, new Date())
  return added
}
