// src/lib/cache.ts
import type { State } from '../types'

const KEY = 'wl-state-cache'
const MAX_AGE = 7 * 86_400_000

export function browserStorage(): Storage | undefined {
  try { return globalThis.localStorage } catch { return undefined }
}

export function saveStateCache(storage: Storage | undefined, data: State, now = Date.now()): void {
  try { storage?.setItem(KEY, JSON.stringify({ savedAt: now, data })) } catch {}
}

export function readStateCache(storage: Storage | undefined, now = Date.now()): State | null {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? 'null') as { savedAt?: unknown; data?: State } | null
    if (!raw || typeof raw.savedAt !== 'number' || !Number.isFinite(raw.savedAt) || !raw.data) return null
    if (now - raw.savedAt > MAX_AGE || now < raw.savedAt - 86_400_000) return null
    if (!Array.isArray(raw.data.items) || !raw.data.settings || !Array.isArray(raw.data.settings.categories)) return null
    return raw.data
  } catch {
    return null
  }
}

export function clearStateCache(storage: Storage | undefined): void {
  try { storage?.removeItem(KEY) } catch {}
}
