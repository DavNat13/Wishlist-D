// server/types.ts
import type { ProductType, Spec } from '../shared/productTypes.js'

export type { ProductType, Spec } from '../shared/productTypes.js'
export type SizeSystem = 'top' | 'pants' | 'shoe' | 'accessory' | 'none'
export type Theme = 'dark' | 'light'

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
  targetDate: string | null
  notes: string
  sizeSystem: SizeSystem
  size: string
  productType: ProductType
  specs: Spec[]
  createdAt: string
  updatedAt: string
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
}
