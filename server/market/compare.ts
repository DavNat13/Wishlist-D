// server/market/compare.ts
import type { ProductType } from '../types.js'
import { abc } from './abc.js'
import { cached, marketKey } from './cache.js'
import { easy } from './easy.js'
import { falabella } from './falabella.js'
import { MATCH_THRESHOLD, searchQueries, similarity, tokens } from './match.js'
import { magento } from './magento.js'
import { mergeComparisons } from './mergeOffers.js'
import { retail } from './retail.js'
import { shopify } from './shopify.js'
import { sodimac } from './sodimac.js'
import { findProduct, offersFor, supports } from './solotodo.js'
import type { ProductContext } from './context.js'
import { SOURCE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer, Searcher, SourceReport } from './types.js'
import { vtexStores } from './vtex.js'
import { COLORS } from './vocab.js'

export interface Comparison {
  offers: Offer[]
  scores: number[]
  marketRef: string
  failed: string[]
}

export async function settleSources(
  entries: Array<[string, Promise<Offer[]>]>,
  ms = SOURCE_TIMEOUT_MS,
): Promise<{ offers: Offer[]; failed: string[] }> {
  const results = await Promise.allSettled(entries.map(([name, promise]) => withTimeout(promise, ms, name)))
  const offers: Offer[] = []
  const failed: string[] = []
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') offers.push(...result.value)
    else failed.push(entries[index][0])
  })
  return { offers, failed: [...new Set(failed)] }
}

const SEARCHERS: Searcher[] = [falabella, retail, sodimac, easy, abc, vtexStores, shopify, magento]

export async function searchAll(query: string, type: ProductType): Promise<{ offers: Offer[]; failed: string[] }> {
  const failed: string[] = []
  const report: SourceReport = (source) => { failed.push(source) }
  const entries = SEARCHERS.map((searcher) =>
    [searcher.name, searcher.search(query, type, report)] as [string, Promise<Offer[]>])
  const result = await settleSources(entries)
  return { offers: result.offers, failed: [...new Set([...failed, ...result.failed])] }
}

async function fromSoloTodo(name: string, type: ProductType, ref: string, context?: ProductContext): Promise<Comparison | null> {
  const id = /^solotodo:(\d+)$/.exec(ref)?.[1]
  if (id) return { offers: await offersFor(Number(id)), scores: [], marketRef: ref, failed: [] }
  const product = await findProduct(name, type, context)
  if (!product) return null
  const offers = await offersFor(product.id)
  return { offers, scores: offers.map(() => product.score), marketRef: `solotodo:${product.id}`, failed: [] }
}

function colorBonus(name: string, title: string): number {
  const wanted = tokens(name).filter((token) => COLORS.has(token.value)).map((token) => token.value)
  if (!wanted.length) return 0
  const other = new Set(tokens(title).map((token) => token.value))
  return wanted.some((color) => other.has(color)) ? 0.05 : 0
}

export function bestPerSeller(name: string, found: Offer[], context?: ProductContext): Array<{ offer: Offer; score: number }> {
  const best = new Map<string, { offer: Offer; score: number; rank: number }>()
  for (const offer of found) {
    const score = similarity(name, offer.title, context, offer.brand)
    if (score < MATCH_THRESHOLD) continue
    const rank = score + colorBonus(name, offer.title)
    const key = `${offer.store}|${offer.seller ?? ''}`.toLowerCase()
    const current = best.get(key)
    if (!current || rank > current.rank || (rank === current.rank && offer.price < current.offer.price)) best.set(key, { offer, score, rank })
  }
  return [...best.values()].sort((a, b) => a.offer.price - b.offer.price).slice(0, 20)
}

async function fromSearch(name: string, type: ProductType, context?: ProductContext): Promise<Comparison> {
  const query = searchQueries(name, context)[0] ?? name
  const result = await searchAll(query, type)
  const scored = bestPerSeller(name, result.offers, context)
  return {
    offers: scored.map((entry) => entry.offer),
    scores: scored.map((entry) => entry.score),
    marketRef: '',
    failed: result.failed,
  }
}

const EMPTY: Comparison = { offers: [], scores: [], marketRef: '', failed: ['comparador'] }

async function compareUncached(name: string, type: ProductType, ref: string, context?: ProductContext): Promise<Comparison> {
  const failed: string[] = []
  const soloPromise = supports(type) || ref.startsWith('solotodo:')
    ? fromSoloTodo(name, type, ref, context).catch(() => { failed.push('SoloTodo'); return null })
    : Promise.resolve(null)
  const webPromise = fromSearch(name, type, context).catch(() => { failed.push('comparador'); return EMPTY })
  const [solo, web] = await Promise.all([soloPromise, webPromise])
  return mergeComparisons(solo, web, failed)
}

export async function compare(name: string, type: ProductType, ref = '', context?: ProductContext): Promise<Comparison> {
  const hint = [context?.brand, context?.color, context?.gender].filter(Boolean).join('|')
  const key = `compare|${marketKey(name, type, ref)}|${hint}`
  const value = await cached(key, () => compareUncached(name, type, ref, context), (result) => result.offers.length > 0)
  return { ...value, offers: [...value.offers], scores: [...value.scores], failed: [...value.failed] }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www\d?|simple)\./, '')
  } catch {
    return ''
  }
}
