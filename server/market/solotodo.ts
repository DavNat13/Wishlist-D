// server/market/solotodo.ts
import type { ProductType, Spec } from '../types.js'
import { kindForDiscount, labelForKind } from './priceKind.js'
import { getJson, toPrice } from './http.js'
import type { ProductContext } from './context.js'
import { MATCH_THRESHOLD, searchQueries, similarity } from './match.js'
import { soloBrand, soloSpecs } from './soloSpecs.js'
import type { Offer, Searcher } from './types.js'

const API = 'https://publicapi.solotodo.com'

const CATEGORIES: Partial<Record<ProductType, string[]>> = {
  phone: ['Celulares'],
  laptop: ['Notebooks'],
  desktop: ['All-in-One', 'Monitores', 'Teclados', 'Mouse', 'Combos Teclado Mouse'],
  tablet: ['Tablets'],
  tv: ['Televisores'],
  audio: ['Audífonos y Headsets', 'Equipos de audio'],
  console: ['Consolas'],
  smartwatch: ['Wearables'],
  appliance: ['Refrigeradores', 'Lavadoras y Secadoras', 'Hornos y Microondas', 'Aspiradoras', 'Lavavajillas', 'Air fryers', 'Hervidores', 'Cafeteras', 'Licuadoras', 'Batidoras', 'Cocinas y encimeras', 'Estufas', 'Ventiladores', 'Planchas', 'Ollas eléctricas', 'Parrillas eléctricas', 'Tostadores', 'Sandwicheras y wafleras', 'Robots de cocina', 'Preparadores de alimentos', 'Exprimidores y sacajugos', 'Calefones', 'Aire Acondicionado Split', 'Aire Acondicionado Portátil', 'Aire Acondicionado Comercial', 'Dispositivos para el cabello'],
  accessory: ['Perfumes, Colonias y Fragancias', 'Accesorios', 'Termos'],
}

interface Named { id: number; name: string }
interface ProductHit extends Named {
  picture_url: string
  brand?: { name?: string } | null
  specs?: Record<string, unknown> | null
}
interface FoundProduct {
  id: number
  name: string
  image: string
  score: number
  brand: string
  specs: Spec[]
}
interface Entity {
  store_id: number
  external_url: string
  name: string
  condition: string
  cell_plan: unknown
  ean: string | null
  seller: string | null
  active_registry: { is_available: boolean; offer_price: string; normal_price: string } | null
}

let stores: Promise<Map<number, string>> | null = null
let categories: Promise<Map<string, number>> | null = null

function storeNames(): Promise<Map<number, string>> {
  stores ??= getJson<Named[]>(`${API}/stores/?page_size=1000`).then((list) => new Map(list.map((s) => [s.id, s.name])))
  return stores
}

function categoryIds(): Promise<Map<string, number>> {
  categories ??= getJson<Named[]>(`${API}/categories/`).then((list) => new Map(list.map((c) => [c.name, c.id])))
  return categories
}

const UNFILTERED: ProductType[] = ['other', 'camera']

export function supports(type: ProductType): boolean {
  return Boolean(CATEGORIES[type]) || UNFILTERED.includes(type)
}

async function categoryFilter(names: string[] | undefined): Promise<string> {
  if (!names) return ''
  const ids = await categoryIds()
  return names.map((name) => ids.get(name)).filter(Boolean).map((id) => `&categories=${id}`).join('')
}

async function hitData(hit: ProductHit): Promise<{ raw: Record<string, unknown> | null; brand: string }> {
  const brand = hit.brand?.name ?? ''
  if (hit.specs && Object.keys(hit.specs).length) return { raw: hit.specs, brand }
  try {
    const detail = await getJson<ProductHit>(`${API}/products/${hit.id}/`)
    return { raw: detail.specs ?? null, brand: brand || detail.brand?.name || '' }
  } catch {
    return { raw: null, brand }
  }
}

export async function findProduct(query: string, type: ProductType, context?: ProductContext): Promise<FoundProduct | null> {
  const filter = await categoryFilter(CATEGORIES[type])
  for (const search of searchQueries(query, context)) {
    const url = `${API}/products/?search=${encodeURIComponent(search)}&page_size=12${filter}`
    const { results } = await getJson<{ results: ProductHit[] }>(url)
    const ranked = results.map((hit) => ({ hit, score: similarity(query, hit.name, context) })).sort((a, b) => b.score - a.score)
    const best = ranked[0]
    if (!best || best.score < MATCH_THRESHOLD) continue
    const { raw, brand } = await hitData(best.hit)
    const brandName = soloBrand(raw, brand)
    return {
      id: best.hit.id, name: best.hit.name, image: best.hit.picture_url, score: best.score,
      brand: brandName, specs: soloSpecs(raw, type, best.hit.name, brandName),
    }
  }
  return null
}

export async function offersFor(productId: number): Promise<Offer[]> {
  const [{ results }, names] = await Promise.all([
    getJson<{ results: Array<{ entities: Entity[] }> }>(`${API}/products/available_entities/?ids=${productId}`),
    storeNames(),
  ])
  const offers = new Map<string, Offer>()
  for (const entity of results[0]?.entities ?? []) {
    const registry = entity.active_registry
    if (entity.cell_plan || !registry?.is_available || !entity.condition.includes('NewCondition')) continue
    const price = toPrice(registry.offer_price)
    if (!price) continue
    const normal = toPrice(registry.normal_price)
    const priceKind = kindForDiscount(price, normal)
    const offer: Offer = {
      store: names.get(entity.store_id) ?? 'Tienda',
      title: entity.name,
      price,
      normalPrice: normal,
      priceKind,
      priceLabel: labelForKind(priceKind),
      url: entity.external_url,
      image: '',
      available: true,
      source: 'solotodo',
      ean: entity.ean ?? undefined,
      ref: `solotodo:${productId}`,
      seller: entity.seller || (names.get(entity.store_id) ?? ''),
      marketplace: Boolean(entity.seller) || /mercado libre|marketplace/i.test(names.get(entity.store_id) ?? ''),
    }
    const previous = offers.get(offer.url)
    if (!previous || offer.price < previous.price) offers.set(offer.url, offer)
  }
  return [...offers.values()].sort((a, b) => a.price - b.price)
}

export const solotodo: Searcher = {
  name: 'SoloTodo',
  async search(query, type) {
    const product = await findProduct(query, type)
    return product ? offersFor(product.id) : []
  },
}
