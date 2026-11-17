// server/db/rows.ts
import type { Category, Item, ProductType, SizeSystem, Spec, Theme } from '../types.js'

export interface ItemRow {
  id: string
  name: string
  price: number
  quantity: number
  url: string
  image: string
  store: string
  category_id: string
  favorite: boolean
  bought: boolean
  bought_at: Date | string | null
  target_date: string | null
  notes: string
  size_system: string
  size: string
  product_type: string
  specs: Spec[] | string
  tracking: boolean
  checked_at: Date | string | null
  check_error: string
  normal_price?: number | null
  available?: boolean | null
  market_ref?: string
  best_store?: string | null
  best_price?: number | null
  best_url?: string | null
  created_at: Date | string
  updated_at: Date | string
}

export interface CategoryRow {
  id: string
  name: string
  color: string
  favorite: boolean
  position: number
}

export interface SettingsRow {
  currency: string
  monthly_budget: number
  theme: string
}

export function iso(value: Date | string | null): string | null {
  if (value === null || value === undefined) return null
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

export function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    quantity: Number(row.quantity),
    url: row.url,
    image: row.image,
    store: row.store,
    categoryId: row.category_id,
    favorite: row.favorite,
    bought: row.bought,
    boughtAt: iso(row.bought_at),
    targetDate: row.target_date,
    notes: row.notes,
    sizeSystem: row.size_system as SizeSystem,
    size: row.size,
    productType: row.product_type as ProductType,
    specs: typeof row.specs === 'string' ? (JSON.parse(row.specs) as Spec[]) : row.specs,
    tracking: row.tracking,
    checkedAt: iso(row.checked_at),
    checkError: row.check_error,
    normalPrice: row.normal_price === null || row.normal_price === undefined ? null : Number(row.normal_price),
    available: row.available ?? null,
    marketRef: row.market_ref ?? '',
    bestOffer: row.best_store && row.best_price && row.best_url ? { store: row.best_store, price: Number(row.best_price), url: row.best_url } : null,
    createdAt: iso(row.created_at) ?? '',
    updatedAt: iso(row.updated_at) ?? '',
  }
}

export function toCategory(row: CategoryRow): Category {
  return { id: row.id, name: row.name, color: row.color, favorite: row.favorite, order: Number(row.position) }
}

export function toTheme(value: string): Theme {
  return value === 'dark' ? 'dark' : 'light'
}
