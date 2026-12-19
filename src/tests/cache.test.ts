// src/tests/cache.test.ts
import { describe, expect, it } from 'vitest'
import * as cache from '../lib/cache'
import type { State } from '../types'

export const data: State = { version: 1, items: [], settings: { currency: 'CLP', monthlyBudget: 0, theme: 'light', categories: [] } }
export function storage(): Storage {
  const values = new Map<string, string>()
  return { get length() { return values.size }, clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null, key: (i) => [...values.keys()][i] ?? null,
    removeItem: (key) => { values.delete(key) }, setItem: (key, value) => { values.set(key, value) } }
}

describe('caché de consulta', () => {
  it('conserva datos hasta siete días inclusive y los elimina al cerrar sesión', () => {
    const store = storage()
    cache.saveStateCache(store, data, 1000)
    expect(cache.readStateCache(store, 1000 + 7 * 86400000)).toEqual(data)
    expect(cache.readStateCache(store, 1001 + 7 * 86400000)).toBeNull()
    cache.clearStateCache(store)
    expect(cache.readStateCache(store, 1000)).toBeNull()
  })
  it.each(['{', '{}', '{"savedAt":1000,"data":{}}', '{"savedAt":1000,"data":{"items":[]}}'])('rechaza datos corruptos: %s', (raw) => {
    const store = storage()
    store.setItem('wl-state-cache', raw)
    expect(cache.readStateCache(store, 1000)).toBeNull()
  })
  it('tolera almacenamiento inaccesible y fechas futuras', () => {
    expect(() => cache.saveStateCache(undefined, data)).not.toThrow()
    expect(cache.readStateCache(undefined)).toBeNull()
    expect(() => cache.clearStateCache(undefined)).not.toThrow()
    const store = storage()
    cache.saveStateCache(store, data, 2 * 86400000)
    expect(cache.readStateCache(store, 0)).toBeNull()
  })
})
