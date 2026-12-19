// server/notify/weekly.ts
import { appUrl } from '../config.js'
import type { Db } from '../db/client.js'
import { loadState } from '../db/state.js'
import type { State } from '../types.js'
import { escape, money } from './format.js'
import { emailEnabled, sendMail } from './mailer.js'
import { todayInSantiago } from './reminders.js'
import { summarizeWeekly } from './weeklyData.js'
import type { WeeklySummary } from './weeklyData.js'
import { renderWeeklyHtml } from './weeklyEmail.js'

export { summarizeWeekly } from './weeklyData.js'

export function shouldSendWeekly(now: Date, last: Date | null): boolean {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', weekday: 'short' }).format(now)
  if (weekday !== 'Mon') return false
  return !last || now.getTime() - last.getTime() >= 6 * 86_400_000
}

export function renderWeekly(
  summary: WeeklySummary,
  state: State,
  now: Date,
): { subject: string; text: string; html: string } {
  const subject = 'Tu resumen semanal de Wishlist-D'
  const budget = state.settings.monthlyBudget > 0 ? `Presupuesto mensual: ${money(state.settings.monthlyBudget)}` : ''
  const groups = [
    { title: 'Oportunidades', empty: 'Sin oportunidades esta semana.', items: summary.opportunities },
    { title: 'Revisión', empty: 'Sin observaciones de revisión.', items: summary.reviews },
    { title: 'Próximas fechas', empty: 'Sin fechas próximas.', items: summary.dates },
  ]
  const textLines = [
    'Tu resumen semanal de Wishlist-D',
    `Semana del ${todayInSantiago(now)}`,
    '',
    `Pendientes: ${summary.pendingCount} · total ${money(summary.pendingTotal)}`,
    `Gasto del mes: ${money(summary.spentThisMonth)}`,
    `Ahorro del mes: ${money(summary.savedThisMonth)}`,
    ...(budget ? [budget] : []),
    ...groups.flatMap((group) => [
      '',
      `${group.title}:`,
      ...(group.items.length ? group.items : [group.empty]).map((entry) => `- ${entry}`),
    ]),
  ]
  const text = `${escape(textLines.join('\n'))}\n\nAbrir Wishlist-D: ${escape(appUrl)}`
  const html = renderWeeklyHtml(summary, state, now)
  return { subject, text, html }
}

export async function sendWeekly(db: Db, now = new Date()): Promise<number> {
  if (!emailEnabled()) return 0
  const [row] = await db.query<{ last_weekly_at: Date | string | null }>('select last_weekly_at from settings where id = 1')
  const last = row?.last_weekly_at ? new Date(row.last_weekly_at) : null
  if (!shouldSendWeekly(now, last)) return 0
  const state = await loadState(db)
  const summary = summarizeWeekly(state, now)
  const { subject, text, html } = renderWeekly(summary, state, now)
  await sendMail(subject, text, html)
  await db.query('update settings set last_weekly_at = $1 where id = 1', [now.toISOString()])
  return 1
}
