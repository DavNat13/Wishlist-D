// src/tests/offline-provider.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import type { WishlistApi } from '../context/WishlistProvider'
import type { AppState } from '../context/reducer'
import type { State } from '../types'

const hooks = vi.hoisted(() => ({
  state: undefined as AppState | undefined,
  effects: [] as Array<() => void | (() => void)>,
  ref: { current: 0 },
}))
vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useReducer: (reduce: (state: AppState, action: never) => AppState, initial: AppState) => {
    hooks.state ??= initial
    return [hooks.state, (action: never) => { hooks.state = reduce(hooks.state!, action) }]
  },
  useEffect: (effect: () => void | (() => void)) => { hooks.effects.push(effect) },
  useMemo: (factory: () => unknown) => factory(),
  useRef: () => hooks.ref,
}))
import { WishlistProvider } from '../context/WishlistProvider'
import { readStateCache, saveStateCache } from '../lib/cache'
import { setOffline } from '../lib/api'

const data: State = { version: 1, items: [], settings: { currency: 'CLP', monthlyBudget: 100, theme: 'light', categories: [] } }
let store: Storage
let cleanup: void | (() => void)
const render = () => (WishlistProvider({ children: null }) as ReactElement<{ value: WishlistApi }>).props.value
const settle = async () => { for (let i = 0; i < 15; i++) await Promise.resolve() }
beforeEach(() => {
  hooks.state = undefined
  hooks.effects = []
  hooks.ref.current = 0
  const values = new Map<string, string>()
  store = { get length() { return values.size }, clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null, key: (i) => [...values.keys()][i] ?? null,
    removeItem: (key) => { values.delete(key) }, setItem: (key, value) => { values.set(key, value) } }
  vi.stubGlobal('localStorage', store)
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('navigator', { onLine: true })
})
afterEach(() => { cleanup?.(); cleanup = undefined; setOffline(false); vi.unstubAllGlobals() })

describe('recuperación del proveedor offline', () => {
  it('recupera caché, bloquea mutaciones y vuelve a cargar al evento online', async () => {
    saveStateCache(store, data)
    let connected = false
    let writes = 0
    vi.stubGlobal('fetch', async (_path: string, init?: RequestInit) => {
      if (init?.method) writes++
      if (!connected) throw new TypeError('network')
      return Response.json({ ...data, version: 2 })
    })
    render()
    cleanup = hooks.effects[0]()
    await settle()
    expect(render().state).toMatchObject({ offline: true, data })
    await expect(render().create({})).rejects.toThrow('Sin conexión')
    expect(writes).toBe(0)
    connected = true
    window.dispatchEvent(new Event('online'))
    await settle()
    expect(render().state).toMatchObject({ offline: false, data: { version: 2 } })
    expect(readStateCache(store)?.version).toBe(2)
    window.dispatchEvent(new Event('offline'))
    expect(render().state.offline).toBe(true)
  })
  it('guarda resultados de mutaciones y replace, y borra ante 401 ajeno a load', async () => {
    vi.stubGlobal('fetch', async () => Response.json(data))
    render()
    cleanup = hooks.effects[0]()
    await settle()
    await render().create({})
    expect(readStateCache(store)).toEqual(data)
    render().replace({ ...data, version: 3 })
    expect(readStateCache(store)?.version).toBe(3)
    const { getOffers } = await import('../lib/api')
    vi.stubGlobal('fetch', async () => new Response('', { status: 401 }))
    await expect(getOffers('x')).rejects.toThrow('unauthorized')
    expect(render().state).toMatchObject({ data: null, needsAuth: true, offline: false })
    expect(readStateCache(store)).toBeNull()
  })
  it('no restaura caché privada tras respuesta tardía cuando se pierde autenticación', async () => {
    let finish!: (response: Response) => void
    vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => { finish = resolve }))
    render()
    cleanup = hooks.effects[0]()
    window.dispatchEvent(new Event('wl:auth-required'))
    finish(Response.json(data))
    await settle()
    expect(render().state.data).toBeNull()
    expect(readStateCache(store)).toBeNull()
  })
})
