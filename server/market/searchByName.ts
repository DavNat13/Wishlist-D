// server/market/searchByName.ts
import { normalize } from '../../shared/text.js'
import type { ProductType, SearchOffer, SearchResponse } from '../types.js'
import { cached, marketKey } from './cache.js'
import { searchAll } from './compare.js'
import type { ProductContext } from './context.js'
import { MATCH_THRESHOLD, searchQueries, similarity } from './match.js'
import { toOfferSummary } from './offerView.js'
import { findProduct, offersFor, supports } from './solotodo.js'
import { SOURCE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer } from './types.js'

const MIN_SCORE = 0.34
const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'para', 'con', 'sin', 'por', 'y', 'e', 'o', 'u', 'en', 'al', 'que', 'su', 'sus', 'se', 'lo'])
const ACCESSORY = ['cargador', 'cable', 'funda', 'repuesto', 'adaptador', 'soporte', 'protector', 'carcasa', 'alargador', 'enchufe', 'tapa', 'mica', 'estuche', 'correa']
const JOIN_UNIT = /(\d)\s+(ml|lt|l|g|kg|gb|tb|mb|cm|mm|m|w|v|hz|mah)\b/g

function fold(text: string): string {
  return normalize(text).replace(JOIN_UNIT, '$1$2').replace(/[^a-z0-9]+/g, ' ').trim()
}

function stem(word: string): string {
  if (word.length >= 5 && word.endsWith('es')) return word.slice(0, -2)
  if (word.length >= 4 && word.endsWith('s')) return word.slice(0, -1)
  return word
}

function words(text: string): string[] {
  return fold(text).split(' ').filter((word) => word.length >= 2 && !STOP.has(word))
}

function sameWord(wanted: string, candidate: string): boolean {
  if (candidate === wanted) return true
  return wanted.length >= 4 && (candidate.startsWith(wanted) || wanted.startsWith(candidate))
}

export function searchScore(query: string, title: string): number {
  const wanted = words(query)
  const have = words(title)
  const base = similarity(query, title)
  if (!wanted.length || !have.length) return 0
  const haveStems = have.map(stem)
  const wantedStems = wanted.map(stem)
  const hits = wantedStems.map((word) => haveStems.some((candidate) => sameWord(word, candidate)))
  const matched = hits.filter(Boolean).length
  if (!matched) return Number((base * 0.5).toFixed(3))
  const coverage = matched / wanted.length
  const leading = hits[0] && haveStems[0] === wantedStems[0] ? 1 : 0
  const mixed = Number((0.6 * coverage + 0.25 * leading + 0.15 * base).toFixed(3))
  const extra = haveStems.some((word) => ACCESSORY.includes(word)) && !wantedStems.some((word) => ACCESSORY.includes(word))
  return extra ? Number((mixed * 0.6).toFixed(3)) : mixed
}

async function soloOffers(name: string, type: ProductType, context?: ProductContext): Promise<Offer[]> {
  if (!supports(type)) return []
  const product = await withTimeout(findProduct(name, type, context), SOURCE_TIMEOUT_MS, 'SoloTodo')
  if (!product) return []
  return withTimeout(offersFor(product.id), SOURCE_TIMEOUT_MS, 'SoloTodo')
}

interface SearchOptions {
  exact?: boolean
  context?: ProductContext
}

function scoreOffer(name: string, offer: Offer, options: SearchOptions): number {
  if (options.exact) return similarity(name, offer.title, options.context, offer.brand)
  return searchScore(name, offer.title)
}

async function run(name: string, type: ProductType, options: SearchOptions): Promise<SearchResponse> {
  const query = options.exact ? searchQueries(name, options.context)[0] ?? name : name
  const soloPromise = soloOffers(name, type, options.context)
    .then((offers) => ({ offers, failed: [] as string[] }))
    .catch(() => ({ offers: [] as Offer[], failed: ['SoloTodo'] }))
  const [web, solo] = await Promise.all([searchAll(query, type), soloPromise])
  const failed = [...new Set([...web.failed, ...solo.failed])]
  const minScore = options.exact ? MATCH_THRESHOLD : MIN_SCORE
  const scored = [...web.offers, ...solo.offers]
    .map((offer) => ({ offer, score: scoreOffer(name, offer, options) }))
    .filter((entry) => entry.score >= minScore)
    .sort((a, b) => b.score - a.score || a.offer.price - b.offer.price)
  const seen = new Set<string>()
  const offers: SearchOffer[] = []
  for (const { offer, score } of scored) {
    const key = `${offer.store}|${offer.seller ?? ''}|${offer.url}`
    if (seen.has(key)) continue
    seen.add(key)
    offers.push({ ...toOfferSummary(offer), image: offer.image, score })
    if (offers.length >= 40) break
  }
  return { offers, failed }
}

export function searchByName(name: string, type: ProductType, options: SearchOptions = {}): Promise<SearchResponse> {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 120)
  const context = options.context
  const hint = [context?.brand, context?.color, context?.gender].filter(Boolean).join('|')
  const mode = options.exact ? `exact|${hint}` : 'fuzzy'
  return cached(`search|${marketKey(clean, type)}|${mode}`, () => run(clean, type, options), (value) => value.offers.length > 0)
}
