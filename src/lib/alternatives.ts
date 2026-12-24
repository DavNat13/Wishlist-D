// src/lib/alternatives.ts
import type { SearchOffer } from '../types'
import { shippingOf, totalOf } from './lowestPrice'

export interface AlternativeOffer extends SearchOffer {
  total: number
  shipping: number | null
}

export function hostOfUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www\d?|simple)\./, '')
  } catch {
    return ''
  }
}

const EXACT_SCORE = 0.72

export function pickAlternatives(
  offers: SearchOffer[],
  ownUrl: string,
  ownTotal: number,
  limit = 5,
): AlternativeOffer[] {
  const mine = hostOfUrl(ownUrl)
  const seen = new Set<string>()
  const out: AlternativeOffer[] = []
  for (const offer of offers) {
    if (!offer.price || offer.price <= 0) continue
    if (offer.score < EXACT_SCORE) continue
    if (mine && hostOfUrl(offer.url) === mine) continue
    const key = offer.url || `${offer.store}|${offer.price}`
    if (seen.has(key)) continue
    const shipping = shippingOf(offer.shipping)
    const total = totalOf(offer.price, shipping)
    if (ownTotal > 0 && total >= ownTotal) continue
    seen.add(key)
    out.push({ ...offer, total, shipping })
  }
  return out.sort((a, b) => a.total - b.total || b.score - a.score).slice(0, limit)
}
