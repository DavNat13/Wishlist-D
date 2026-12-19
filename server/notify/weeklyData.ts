// server/notify/weeklyData.ts
import type { State } from '../types.js'
import { money } from './format.js'
import { daysLeft, todayInSantiago } from './reminders.js'

export interface WeeklySummary {
  pendingCount: number
  pendingTotal: number
  spentThisMonth: number
  savedThisMonth: number
  opportunities: string[]
  reviews: string[]
  dates: string[]
  issues?: string[]
  upcoming?: string[]
}

export function monthKey(iso: string, timeZone = 'America/Santiago'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' }).format(new Date(iso))
}

function clean(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
}

export function summarizeWeekly(state: State, now: Date): WeeklySummary {
  const pending = state.items.filter((item) => !item.bought)
  const month = monthKey(now.toISOString())
  const bought = state.items.filter((item) => item.bought && item.boughtAt && monthKey(item.boughtAt) === month)
  const pendingTotal = pending.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const spentThisMonth = bought.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const savedThisMonth = bought.reduce((sum, item) => sum + item.savedAmount * item.quantity, 0)
  const deals = pending
    .filter((item) => item.bestOffer && item.price > 0 && item.bestOffer.price < item.price * 0.97)
    .map((item) => ({ item, saving: item.price - (item.bestOffer?.price ?? 0) }))
    .sort((a, b) => b.saving - a.saving)
    .map(({ item }) => `${item.name}: ${money(item.bestOffer?.price ?? 0)} en ${item.bestOffer?.store ?? ''}`)
  const targets = pending
    .filter((item) => (item.targetPrice ?? 0) > 0 && item.price <= (item.targetPrice ?? 0))
    .map((item) => `${item.name}: alcanzó tu precio objetivo de ${money(item.targetPrice ?? 0)}`)
  const opportunities = [...deals, ...targets].slice(0, 5)
  const reviews = pending
    .filter((item) => item.checkError || item.checkWarning)
    .slice(0, 5)
    .map((item) => `${item.name}: ${clean([item.checkError, item.checkWarning].filter(Boolean).join(' · '))}`)
  const today = todayInSantiago(now)
  const dates = pending
    .filter((item) => item.targetDate && daysLeft(item.targetDate, today) >= 0 && daysLeft(item.targetDate, today) <= 7)
    .sort((a, b) => (a.targetDate ?? '').localeCompare(b.targetDate ?? ''))
    .slice(0, 5)
    .map((item) => {
      const days = daysLeft(item.targetDate ?? '', today)
      return `${item.name}: ${item.targetDate} (${days === 0 ? 'hoy' : `en ${days} día${days === 1 ? '' : 's'}`})`
    })
  const summary: WeeklySummary = {
    pendingCount: pending.length, pendingTotal, spentThisMonth, savedThisMonth, opportunities, reviews, dates,
  }
  Object.defineProperties(summary, {
    issues: { value: reviews, enumerable: false },
    upcoming: { value: dates, enumerable: false },
  })
  return summary
}
