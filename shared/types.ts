// shared/types.ts
import type { ProductType, Spec } from './productTypes'
export type { ProductType, Spec } from './productTypes'
export type SizeSystem = 'top' | 'pants' | 'shoe' | 'accessory' | 'none'
export type Theme = 'dark' | 'light'
export type PriceKind = 'card' | 'offer' | 'normal' | 'unknown'
export interface PriceStats {
  min: number
  max: number
  avg: number
  samples: number
  minStore: string
}
export interface PriceInsight {
  median: number
  lowest: number
  lowestAt: string
  samples: number
}
export interface Category {
  id: string
  name: string
  color: string
  favorite: boolean
  order: number
}
export interface Item {
  id: string
  name: string
  price: number
  quantity: number
  url: string
  image: string
  store: string
  categoryId: string
  favorite: boolean
  bought: boolean
  boughtAt: string | null
  targetPrice: number | null
  paidPrice: number | null
  savedAmount: number
  priceKind: PriceKind
  priceLabel: string
  checkWarning: string
  priceStats: PriceStats | null
  priceInsight?: PriceInsight | null
  targetDate: string | null
  notes: string
  sizeSystem: SizeSystem
  size: string
  productType: ProductType
  specs: Spec[]
  tracking: boolean
  checkedAt: string | null
  checkError: string
  normalPrice?: number | null
  available?: boolean | null
  shipping?: number | null
  marketRef?: string
  bestOffer?: BestOffer | null
  createdAt: string
  updatedAt: string
}
export interface BestOffer {
  priceKind: PriceKind
  priceLabel: string
  normalPrice: number | null
  shipping?: number | null
  store: string
  price: number
  url: string
}
export interface OfferSummary {
  priceKind: PriceKind
  priceLabel: string
  normalPrice: number | null
  shipping?: number | null
  store: string
  price: number
  url: string
  title: string
  seller: string
  marketplace: boolean
}
export interface OfferView extends OfferSummary {
  image: string
  source: string
  score: number
  seenAt: string
  previousPrice?: number | null
  minPrice90?: number | null
}
export interface PricePoint {
  price: number
  store: string
  source: string
  recordedAt: string
}
export interface Notice {
  id: number
  itemId: string | null
  kind: 'price_drop' | 'price_rise' | 'back_in_stock' | 'better_offer' | 'check_failed' | 'info' | 'login' | 'security' | 'target_hit' | 'date_soon'
  title: string
  body: string
  url: string
  read: boolean
  createdAt: string
}
export interface Settings {
  currency: 'CLP'
  monthlyBudget: number
  theme: Theme
  categories: Category[]
}
export interface State {
  version: number
  settings: Settings
  items: Item[]
}
export interface PreviewResult {
  priceKind?: PriceKind
  priceLabel?: string
  name: string
  price: number | null
  image: string
  store: string
  currency: string
  sizeSystem: SizeSystem
  productType: ProductType
  specs: Spec[]
  source: string
  partial: boolean
  needsName?: boolean
  normalPrice?: number | null
  available?: boolean | null
  shipping?: number | null
  brand?: string
  marketRef?: string
  priceReferential?: boolean
  referentialStore?: string
  offers?: OfferSummary[]
  failed?: string[]
}
export interface PreviewCompare {
  offers: OfferSummary[]
  failed: string[]
  marketRef: string
}
export type { SearchOffer, SearchResponse } from './searchTypes'
