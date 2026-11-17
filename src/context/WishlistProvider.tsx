// src/context/WishlistProvider.tsx
import { createContext, useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'
import * as api from '../lib/api'
import type { ItemPayload } from '../lib/api'
import type { Filters } from '../lib/selectors'
import type { Settings, State } from '../types'
import type { AppState } from './reducer'
import { initialState, reducer } from './reducer'

export interface WishlistApi {
  state: AppState
  create: (item: ItemPayload) => Promise<void>
  update: (id: string, patch: ItemPayload) => Promise<void>
  remove: (id: string) => Promise<void>
  saveSettings: (patch: Partial<Settings>) => Promise<void>
  setFilters: (patch: Partial<Filters>) => void
  reload: () => Promise<void>
  replace: (data: State) => void
}

export const WishlistContext = createContext<WishlistApi | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  async function load() {
    try {
      dispatch({ type: 'loaded', data: await api.getState() })
    } catch (error) {
      if (error instanceof api.AuthError) dispatch({ type: 'authRequired' })
      else dispatch({ type: 'error' })
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function apply(call: Promise<State>) {
    try {
      dispatch({ type: 'setData', data: await call })
    } catch (error) {
      if (error instanceof api.AuthError) dispatch({ type: 'authRequired' })
      throw error
    }
  }

  const value = useMemo<WishlistApi>(() => ({
    state,
    create: (item) => apply(api.createItem(item)),
    update: (id, patch) => apply(api.updateItem(id, patch)),
    remove: (id) => apply(api.deleteItem(id)),
    saveSettings: (patch) => apply(api.saveSettings(patch)),
    setFilters: (patch) => dispatch({ type: 'filters', patch }),
    reload: load,
    replace: (data) => dispatch({ type: 'setData', data }),
  }), [state])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
