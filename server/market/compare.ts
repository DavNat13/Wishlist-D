// server/market/compare.ts
import type { ProductType } from '../types.js'
import { falabella } from './falabella.js'
import { MATCH_THRESHOLD, searchQueries, similarity, tokens } from './match.js'
import { magento } from './magento.js'
import { retail } from './retail.js'
import { shopify } from './shopify.js'
import { findProduct, offersFor, supports } from './solotodo.js'
import type { Offer } from './types.js'
import { COLORS } from './vocab.js'

export interface Comparison {
  offers: Offer[]
  scores: number[]
  marketRef: string
}

async function fromSoloTodo(name: string, type: ProductType, ref: string): Promise<Comparison | null> {
  const id = /^solotodo:(\d+)$/.exec(ref)?.[1]
  if (id) return { offers: await offersFor(Number(id)), scores: [], marketRef: ref }
  const product = await findProduct(name, type)
  if (!product) return null
  const offers = await offersFor(product.id)
  return { offers, scores: offers.map(() => product.score), marketRef: `solotodo:${product.id}` }
}

function colorBonus(name: string, title: string): number {
  const wanted = tokens(name).filter((token) => COLORS.has(token.value)).map((token) => token.value)
  if (!wanted.length) return 0
  const other = new Set(tokens(title).map((token) => token.value))
  return wanted.some((color) => other.has(color)) ? 0.05 : 0
}

export function bestPerSeller(name: string, found: Offer[]): Array<{ offer: Offer; score: number }> {
  const best = new Map<string, { offer: Offer; score: number; rank: number }>()
  for (const offer of found) {
    const score = similarity(name, offer.title)
    if (score < MATCH_THRESHOLD) continue
    const rank = score + colorBonus(name, offer.title)
    const key = `${offer.store}|${offer.seller ?? ''}`.toLowerCase()
    const current = best.get(key)
    if (!current || rank > current.rank || (rank === current.rank && offer.price < current.offer.price)) best.set(key, { offer, score, rank })
  }
  return [...best.values()].sort((a, b) => a.offer.price - b.offer.price).slice(0, 20)
}

async function fromSearch(name: string, type: ProductType): Promise<Comparison> {
  const query = searchQueries(name)[0] ?? name
  const sources = await Promise.allSettled([falabella.search(query, type), retail.search(query, type), shopify.search(query, type), magento.search(query, type)])
  const found = sources.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  const scored = bestPerSeller(name, found)
  return { offers: scored.map((entry) => entry.offer), scores: scored.map((entry) => entry.score), marketRef: '' }
}

export async function compare(name: string, type: ProductType, ref = ''): Promise<Comparison> {
  if (supports(type) || ref.startsWith('solotodo:')) {
    const result = await fromSoloTodo(name, type, ref)
    if (result && result.offers.length) return result
  }
  return fromSearch(name, type)
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www\d?|simple)\./, '')
  } catch {
    return ''
  }
}
