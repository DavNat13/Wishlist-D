// server/notify/reminders.ts
import type { Db } from '../db/client.js'
import { addNotice } from './notices.js'

export function todayInSantiago(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(now)
}

export function daysLeft(target: string, today: string): number {
  const [y1, m1, d1] = target.split('-').map(Number)
  const [y2, m2, d2] = today.split('-').map(Number)
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return NaN
  return Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 86_400_000)
}

export async function notifyDates(db: Db, now = new Date()): Promise<number> {
  const today = todayInSantiago(now)
  const rows = await db.query<{ id: string; name: string; url: string; target_date: string }>(
    `select id, name, url, target_date from items
     where not bought and target_date is not null and target_date <> '' order by target_date limit 500`,
  )
  let created = 0
  for (const item of rows) {
    const days = daysLeft(item.target_date, today)
    if (Number.isNaN(days) || days < 0 || days > 7) continue
    const name = item.name.slice(0, 70)
    const notice = days === 0
      ? { itemId: item.id, kind: 'date_soon' as const, title: `Hoy vence: ${name}`, body: `Tu fecha objetivo para ${item.name.slice(0, 80)} es hoy.`, url: item.url }
      : { itemId: item.id, kind: 'date_soon' as const, title: `${name}: fecha objetivo ${item.target_date}`, body: `Faltan ${days} día${days === 1 ? '' : 's'} para tu fecha objetivo.`, url: item.url }
    if (await addNotice(db, notice, 30)) created += 1
  }
  return created
}
