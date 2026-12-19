// shared/priceVerdict.ts
import type { PricePoint, PriceStats } from './types'

export type Verdict = 'good' | 'fair' | 'wait' | 'unknown'
export const VERDICT_LABEL: Record<Verdict, string> = {
  good: 'Buen precio', fair: 'Precio habitual', wait: 'Mejor esperar', unknown: '',
}

export function pointsInRange(points: PricePoint[], days: number, now = Date.now()): PricePoint[] {
  const from = now - days * 86_400_000
  return points.filter((point) => new Date(point.recordedAt).getTime() >= from)
}

export function statsOf(points: PricePoint[]): PriceStats | null {
  let min = Infinity, max = -Infinity, total = 0, minStore = ''
  for (const point of points) {
    if (point.price < min) { min = point.price; minStore = point.store }
    if (point.price > max) max = point.price
    total += point.price
  }
  const samples = points.length
  if (!samples) return null
  return { min, max, avg: Math.round(total / samples), samples, minStore }
}

export function verdictFrom(stats: PriceStats | null, current: number, targetPrice = 0): Verdict {
  if (targetPrice > 0 && current > 0 && current <= targetPrice) return 'good'
  if (!stats || stats.samples < 4 || !stats.min || !stats.avg || !current) return 'unknown'
  if (current <= stats.min * 1.02 || current <= stats.avg * 0.9) return 'good'
  if (current >= stats.avg * 1.05) return 'wait'
  return 'fair'
}
