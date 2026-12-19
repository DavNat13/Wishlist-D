// src/context/WishlistProvider.tsx
import { createContext, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'
import * as api from '../lib/api'
import type { ItemPayload } from '../lib/api'
import { browserStorage, clearStateCache, readStateCache, saveStateCache } from '../lib/cache'
import type { Filters } from '../lib/selectors'
import type { Settings, State } from '../types'
import type { AppState } from './reducer'
import { initialState, reducer } from './reducer'

export interface WishlistApi {
  state: AppState
  create: (item: ItemPayload) => Promise<State>
  update: (id: string, patch: ItemPayload) => Promise<State>
  remove: (id: string) => Promise<State>
  saveSettings: (patch: Partial<Settings>) => Promise<State>
  setFilters: (patch: Partial<Filters>) => void
  reload: () => Promise<void>
  replace: (data: State) => void
}

export const WishlistContext = createContext<WishlistApi | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const generation = useRef(0)

  function authRequired() {
    generation.current += 1
    api.setOffline(false)
    clearStateCache(browserStorage())
    dispatch({ type: 'authRequired' })
  }

  function replace(data: State) {
    api.setOffline(false)
    saveStateCache(browserStorage(), data)
    dispatch({ type: 'setData', data })
  }

  async function load() {
    const current = ++generation.current
    try {
      const data = await api.getState()
      if (current !== generation.current) return
      api.setOffline(false)
      dispatch({ type: 'loaded', data })
      saveStateCache(browserStorage(), data)
    } catch (error) {
      if (current !== generation.current) return
      if (error instanceof api.AuthError) authRequired()
      else {
        const cached = readStateCache(browserStorage())
        api.setOffline(true)
        dispatch(cached ? { type: 'loaded', data: cached, offline: true } : { type: 'error' })
      }
    }
  }

  useEffect(() => {
    function disconnected() {
      generation.current += 1
      api.setOffline(true)
      dispatch({ type: 'offline' })
    }
    window.addEventListener('offline', disconnected)
    window.addEventListener('online', load)
    window.addEventListener('wl:auth-required', authRequired)
    void load()
    return () => {
      generation.current += 1
      api.setOffline(false)
      window.removeEventListener('offline', disconnected)
      window.removeEventListener('online', load)
      window.removeEventListener('wl:auth-required', authRequired)
    }
  }, [])

  async function apply(call: () => Promise<State>): Promise<State> {
    if (state.offline) throw new Error('Sin conexión · solo lectura')
    const current = generation.current
    try {
      const data = await call()
      if (current === generation.current) replace(data)
      return data
    } catch (error) {
      if (error instanceof api.AuthError) authRequired()
      throw error
    }
  }

  const value = useMemo<WishlistApi>(() => ({
    state,
    create: (item) => apply(() => api.createItem(item)),
    update: (id, patch) => apply(() => api.updateItem(id, patch)),
    remove: (id) => apply(() => api.deleteItem(id)),
    saveSettings: (patch) => apply(() => api.saveSettings(patch)),
    setFilters: (patch) => dispatch({ type: 'filters', patch }),
    reload: load,
    replace,
  }), [state])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
