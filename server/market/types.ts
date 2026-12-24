// server/market/types.ts
import type { PriceKind, ProductType, Spec } from '../types.js'

export interface Offer {
  priceKind?: PriceKind
  priceLabel?: string
  store: string
  title: string
  brand?: string
  price: number
  normalPrice: number | null
  shipping?: number | null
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
  priceKind?: PriceKind
  priceLabel?: string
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

export type SourceReport = (source: string) => void

export interface Searcher {
  name: string
  search(query: string, type: ProductType, report?: SourceReport): Promise<Offer[]>
}
