// server/market/searchByName.ts
import { normalize } from '../../shared/text.js'
import type { ProductType, SearchOffer, SearchResponse } from '../types.js'
import { cached, marketKey } from './cache.js'
import { searchAll } from './compare.js'
import { similarity } from './match.js'
import { toOfferSummary } from './offerView.js'
import { findProduct, offersFor, supports } from './solotodo.js'
import { SOURCE_TIMEOUT_MS, withTimeout } from './timeout.js'
import type { Offer } from './types.js'

const MIN_SCORE = 0.34

function searchScore(query: string, title: string): number {
  const base = similarity(query, title)
  const words = normalize(query).split(/\s+/).filter((word) => word.length >= 3)
  if (!words.length) return base
  const text = normalize(title)
  const hits = words.filter((word) => {
    const stem = word.replace(/(es|s)$/, '')
    return text.includes(word) || (stem.length >= 3 && text.includes(stem))
  }).length
  return Math.max(base, Number((hits / words.length).toFixed(3)))
}

async function soloOffers(name: string, type: ProductType): Promise<Offer[]> {
  if (!supports(type)) return []
  const product = await withTimeout(findProduct(name, type), SOURCE_TIMEOUT_MS, 'SoloTodo')
  if (!product) return []
  return withTimeout(offersFor(product.id), SOURCE_TIMEOUT_MS, 'SoloTodo')
}

async function run(name: string, type: ProductType): Promise<SearchResponse> {
  const soloPromise = soloOffers(name, type)
    .then((offers) => ({ offers, failed: [] as string[] }))
    .catch(() => ({ offers: [] as Offer[], failed: ['SoloTodo'] }))
  const [web, solo] = await Promise.all([searchAll(name, type), soloPromise])
  const failed = [...new Set([...web.failed, ...solo.failed])]
  const scored = [...web.offers, ...solo.offers]
    .map((offer) => ({ offer, score: searchScore(name, offer.title) }))
    .filter((entry) => entry.score >= MIN_SCORE)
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

export function searchByName(name: string, type: ProductType): Promise<SearchResponse> {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 120)
  return cached(`search|${marketKey(clean, type)}`, () => run(clean, type), (value) => value.offers.length > 0)
}
