// server/notify/push.ts
import { vapid } from '../config.js'
import type { Db } from '../db/client.js'
import { resolvePublic } from '../extractor/guard.js'
import type { PushSubscriptionInput } from './pushRules.js'

const MAX_SUBSCRIPTIONS = 20

export interface PushNotice {
  itemId: string | null
  kind: string
  title: string
  body: string
}

export interface StoredSubscription {
  endpoint: string
  p256dh: string
  auth: string
  failures: number
}

export function pushEnabled(): boolean {
  return Boolean(vapid.publicKey && vapid.privateKey)
}

export async function listSubscriptions(db: Db): Promise<StoredSubscription[]> {
  return db.query<StoredSubscription>('select endpoint, p256dh, auth, failures from push_subscriptions')
}

export async function saveSubscription(db: Db, sub: PushSubscriptionInput, userAgent: string): Promise<void> {
  try {
    await resolvePublic(sub.endpoint)
  } catch {
    throw new Error('host_not_allowed')
  }
  const existing = await db.query('select 1 from push_subscriptions where endpoint = $1', [sub.endpoint])
  if (!existing.length) {
    const [row] = await db.query<{ total: number }>('select count(*)::int as total from push_subscriptions')
    if (Number(row?.total ?? 0) >= MAX_SUBSCRIPTIONS) throw new Error('too_many_subscriptions')
  }
  await db.query(
    `insert into push_subscriptions (endpoint, p256dh, auth, user_agent) values ($1, $2, $3, $4)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth,
       user_agent = excluded.user_agent, failures = 0`,
    [sub.endpoint, sub.keys.p256dh, sub.keys.auth, userAgent.slice(0, 200)],
  )
}

export async function removeSubscription(db: Db, endpoint: string): Promise<void> {
  await db.query('delete from push_subscriptions where endpoint = $1', [endpoint])
}

export async function sendPush(db: Db, notice: PushNotice): Promise<void> {
  if (!pushEnabled()) return
  const subscriptions = await listSubscriptions(db)
  if (!subscriptions.length) return
  const webpush = await import('web-push')
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey)
  const payload = JSON.stringify({
    title: notice.title.slice(0, 120),
    body: notice.body.slice(0, 200),
    itemId: notice.itemId ?? '',
    tag: notice.kind,
  })
  for (const sub of subscriptions) {
    const subscription = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }
    try {
      try {
        await resolvePublic(sub.endpoint)
      } catch {
        throw new Error('host_not_allowed')
      }
      await webpush.sendNotification(subscription, payload, { TTL: 3600 })
      await db.query('update push_subscriptions set last_ok_at = now(), failures = 0 where endpoint = $1', [sub.endpoint])
    } catch (error) {
      const status = Number((error as { statusCode?: unknown } | null)?.statusCode ?? 0)
      if (status === 404 || status === 410) {
        await db.query('delete from push_subscriptions where endpoint = $1', [sub.endpoint])
        continue
      }
      await db.query('update push_subscriptions set failures = failures + 1 where endpoint = $1', [sub.endpoint])
      await db.query('delete from push_subscriptions where endpoint = $1 and failures >= 5', [sub.endpoint])
      console.error('push', error instanceof Error ? error.message : 'error')
    }
  }
}
