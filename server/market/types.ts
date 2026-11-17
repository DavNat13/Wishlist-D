// server/market/types.ts
import type { ProductType, Spec } from '../types.js'

export interface Offer {
  store: string
  title: string
  price: number
  normalPrice: number | null
  url: string
  image: string
  available: boolean
  source: 'solotodo' | 'falabella' | 'shopify' | 'retail' | 'pagina'
  seller?: string
  marketplace?: boolean
  ean?: string
  ref?: string
}

export interface ProductData {
  name: string
  price: number | null
  normalPrice: number | null
  currency: string
  image: string
  store: string
  brand: string
  available: boolean | null
  specs: Spec[]
  productType: ProductType
  source: string
  marketRef: string
}

export interface Searcher {
  name: string
  search(query: string, type: ProductType): Promise<Offer[]>
}
