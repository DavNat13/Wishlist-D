// src/context/WishlistProvider.tsx
import { createContext, useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'
import * as api from '../lib/api'
import type { ItemPayload } from '../lib/api'
import type { Filters } from '../lib/selectors'
import type { Settings } from '../types'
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

  const value = useMemo<WishlistApi>(() => ({
    state,
    create: async (item) => dispatch({ type: 'setData', data: await api.createItem(item) }),
    update: async (id, patch) => dispatch({ type: 'setData', data: await api.updateItem(id, patch) }),
    remove: async (id) => dispatch({ type: 'setData', data: await api.deleteItem(id) }),
    saveSettings: async (patch) => dispatch({ type: 'setData', data: await api.saveSettings(patch) }),
    setFilters: (patch) => dispatch({ type: 'filters', patch }),
    reload: load,
  }), [state])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
