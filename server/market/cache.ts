// server/market/cache.ts
import { normalize } from '../../shared/text.js'
import type { ProductType } from '../types.js'

interface Entry<T> {
  value: T
  expires: number
}

const store = new Map<string, Entry<unknown>>()
const MAX_ENTRIES = 200

export function cacheTtl(): number {
  const value = Number(process.env.MARKET_CACHE_MS ?? 600000)
  return Number.isFinite(value) && value >= 0 ? value : 600000
}

export function marketKey(name: string, type: ProductType, ref = ''): string {
  return `${type}|${ref || normalize(name)}`
}

export async function cached<T>(key: string, load: () => Promise<T>, keep: (value: T) => boolean = () => true): Promise<T> {
  const ttl = cacheTtl()
  const now = Date.now()
  const hit = store.get(key) as Entry<T> | undefined
  if (hit && hit.expires > now) return hit.value
  const value = await load()
  if (ttl > 0 && keep(value)) {
    if (store.size >= MAX_ENTRIES) {
      for (const [entryKey, entry] of store) if (entry.expires <= now) store.delete(entryKey)
      if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string)
    }
    store.set(key, { value, expires: now + ttl })
  }
  return value
}

export function clearMarketCache(): void {
  store.clear()
}
