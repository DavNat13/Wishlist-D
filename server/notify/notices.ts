// server/notify/notices.ts
import type { Db } from '../db/client.js'
import type { Notice } from '../types.js'
import { sendPush } from './push.js'

export interface NewNotice {
  itemId: string | null
  kind: Notice['kind']
  title: string
  body: string
  url?: string
}

interface NoticeRow {
  id: number
  item_id: string | null
  kind: Notice['kind']
  title: string
  body: string
  url: string
  read_at: Date | string | null
  created_at: Date | string
}

export async function addNotice(db: Db, notice: NewNotice, dedupeDays = 3): Promise<boolean> {
  const recent = await db.query(
    `select 1 from notifications where kind = $1 and title = $2 and coalesce(item_id::text, '') = coalesce($3::text, '')
     and created_at > now() - ($4 || ' days')::interval`,
    [notice.kind, notice.title, notice.itemId, String(dedupeDays)],
  )
  if (recent.length) return false
  await db.query(
    'insert into notifications (item_id, kind, title, body, url) values ($1, $2, $3, $4, $5)',
    [notice.itemId, notice.kind, notice.title.slice(0, 200), notice.body.slice(0, 1000), notice.url ?? ''],
  )
  void sendPush(db, notice).catch((error: unknown) => console.error('push', error instanceof Error ? error.message : 'error'))
  return true
}

function toNotice(row: NoticeRow): Notice {
  return {
    id: Number(row.id),
    itemId: row.item_id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    url: row.url,
    read: row.read_at !== null,
    createdAt: new Date(row.created_at).toISOString(),
  }
}

export async function listNotices(db: Db, limit = 50): Promise<{ notices: Notice[]; unread: number }> {
  const rows = await db.query<NoticeRow>('select * from notifications order by created_at desc, id desc limit $1', [limit])
  const [count] = await db.query<{ total: number }>('select count(*)::int as total from notifications where read_at is null')
  return { notices: rows.map(toNotice), unread: Number(count?.total ?? 0) }
}

export async function markRead(db: Db, ids: number[] | 'all'): Promise<void> {
  if (ids === 'all') await db.query('update notifications set read_at = now() where read_at is null')
  else await db.query('update notifications set read_at = now() where id = any($1::bigint[]) and read_at is null', [ids])
}

export async function pendingEmail(db: Db): Promise<Notice[]> {
  const rows = await db.query<NoticeRow>(
    `select * from notifications where emailed_at is null and kind in ('price_drop', 'better_offer', 'back_in_stock', 'login', 'security', 'target_hit', 'date_soon')
     and created_at > now() - interval '7 days' order by created_at`,
  )
  return rows.map(toNotice)
}

export async function markEmailed(db: Db, ids: number[]): Promise<void> {
  if (ids.length) await db.query('update notifications set emailed_at = now() where id = any($1::bigint[])', [ids])
}
