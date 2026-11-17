// server/market/compare.ts
import type { ProductType } from '../types.js'
import { falabella } from './falabella.js'
import { MATCH_THRESHOLD, similarity } from './match.js'
import { shopify } from './shopify.js'
import { findProduct, offersFor, supports } from './solotodo.js'
import type { Offer } from './types.js'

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

async function fromSearch(name: string, type: ProductType): Promise<Comparison> {
  const sources = await Promise.allSettled([falabella.search(name, type), shopify.search(name, type)])
  const found = sources.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  const scored = found
    .map((offer) => ({ offer, score: similarity(name, offer.title) }))
    .filter((entry) => entry.score >= MATCH_THRESHOLD)
    .sort((a, b) => a.offer.price - b.offer.price)
    .slice(0, 15)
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
