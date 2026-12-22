// shared/priceVerdict.ts
import type { PriceInsight, PricePoint, PriceStats } from './types'

export type Verdict = 'good' | 'fair' | 'wait' | 'unknown'
export const VERDICT_LABEL: Record<Verdict, string> = {
  good: 'Buen precio', fair: 'Precio habitual', wait: 'Mejor esperar', unknown: '',
}
export type DealVerdict = 'real' | 'inflated' | 'unknown'
export const DEAL_LABEL: Record<DealVerdict, string> = {
  real: 'Descuento real', inflated: 'Descuento inflado', unknown: '',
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

export function medianPrice(points: PricePoint[]): number | null {
  const prices = points.map((point) => point.price).filter((price) => price > 0).sort((a, b) => a - b)
  if (!prices.length) return null
  const middle = Math.floor(prices.length / 2)
  const value = prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2
  return Math.round(value)
}

export function verdictFrom(stats: PriceStats | null, current: number, targetPrice = 0): Verdict {
  if (targetPrice > 0 && current > 0 && current <= targetPrice) return 'good'
  if (!stats || stats.samples < 4 || !stats.min || !stats.avg || !current) return 'unknown'
  if (current <= stats.min * 1.02 || current <= stats.avg * 0.9) return 'good'
  if (current >= stats.avg * 1.05) return 'wait'
  return 'fair'
}

export function dealVerdict(
  current: number,
  normalPrice: number | null | undefined,
  median: number | null | undefined,
): DealVerdict {
  if (!current || !normalPrice || !median || normalPrice <= current) return 'unknown'
  if (current * 100 <= median * 92) return 'real'
  if (normalPrice * 100 >= median * 115) return 'inflated'
  return 'unknown'
}

export function hasEnoughHistory(insight: PriceInsight | null | undefined): boolean {
  return (insight?.samples ?? 0) >= 4
}

export function lowLabel(current: number, lowest: number | null | undefined): string {
  if (!current || !lowest) return ''
  if (current <= lowest) return 'Mínimo histórico'
  if (current * 100 <= lowest * 105) return 'Cerca del mínimo'
  return ''
}

export function historicalLow(points: PricePoint[]): { lowest: number; lowestAt: string } | null {
  let best: PricePoint | null = null
  for (const point of points) {
    if (!point.price) continue
    if (!best || point.price < best.price) { best = point; continue }
    if (point.price === best.price && new Date(point.recordedAt).getTime() > new Date(best.recordedAt).getTime()) best = point
  }
  return best ? { lowest: best.price, lowestAt: best.recordedAt } : null
}
