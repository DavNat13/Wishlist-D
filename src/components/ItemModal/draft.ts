// src/components/ItemModal/draft.ts
import type { Item, ProductType, SizeSystem, Spec } from '../../types'
import { cleanSpecs } from '../../lib/specs'

export const NEW_CATEGORY = '__nueva__'

export interface Draft {
  id?: string
  autoFill?: boolean
  name: string
  price: number
  shipping: number | null
  targetPrice: number
  quantity: number
  url: string
  image: string
  store: string
  categoryId: string
  favorite: boolean
  bought: boolean
  targetDate: string
  notes: string
  sizeSystem: SizeSystem
  size: string
  productType: ProductType
  specs: Spec[]
  marketRef: string
}

export function emptyDraft(categoryId: string): Draft {
  return {
    name: '',
    price: 0,
    shipping: null,
    targetPrice: 0,
    quantity: 1,
    url: '',
    image: '',
    store: '',
    categoryId,
    favorite: false,
    bought: false,
    targetDate: '',
    notes: '',
    sizeSystem: 'none',
    size: '',
    productType: 'other',
    specs: [],
    marketRef: '',
  }
}

export function draftFrom(item: Item): Draft {
  return {
    id: item.id,
    name: item.name,
    price: item.price,
    shipping: item.shipping ?? null,
    targetPrice: item.targetPrice ?? 0,
    quantity: item.quantity,
    url: item.url,
    image: item.image,
    store: item.store,
    categoryId: item.categoryId,
    favorite: item.favorite,
    bought: item.bought,
    targetDate: item.targetDate ?? '',
    notes: item.notes,
    sizeSystem: item.sizeSystem,
    size: item.size,
    productType: item.productType,
    specs: item.specs,
    marketRef: item.marketRef ?? '',
  }
}

export function draftPayload(draft: Draft) {
  return {
    name: draft.name.trim(),
    price: Math.max(0, Math.round(draft.price)),
    shipping: draft.shipping == null ? null : Math.max(0, Math.round(draft.shipping)),
    targetPrice: draft.targetPrice > 0 ? Math.round(draft.targetPrice) : null,
    quantity: Math.max(1, Math.round(draft.quantity)),
    url: draft.url.trim(),
    image: draft.image.trim(),
    store: draft.store.trim(),
    categoryId: draft.categoryId,
    favorite: draft.favorite,
    bought: draft.bought,
    targetDate: draft.targetDate || null,
    notes: draft.notes.trim(),
    sizeSystem: draft.sizeSystem,
    size: draft.size,
    productType: draft.productType,
    specs: cleanSpecs(draft.specs),
    marketRef: draft.marketRef,
  }
}
