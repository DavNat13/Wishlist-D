// src/context/reducer.ts
import type { Filters } from '../lib/selectors'
import type { State } from '../types'

export interface AppState {
  data: State | null
  filters: Filters
  loading: boolean
  needsAuth: boolean
  offline: boolean
}

export const initialFilters: Filters = {
  tab: 'pending',
  search: '',
  categoryId: 'all',
  type: 'all',
  favoritesOnly: false,
  sort: 'recent',
}

export const initialState: AppState = {
  data: null,
  filters: initialFilters,
  loading: true,
  needsAuth: false,
  offline: false,
}

export type Action =
  | { type: 'loaded'; data: State; offline?: boolean }
  | { type: 'offline' }
  | { type: 'setData'; data: State }
  | { type: 'filters'; patch: Partial<Filters> }
  | { type: 'authRequired' }
  | { type: 'error' }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'loaded':
      return { ...state, data: action.data, loading: false, needsAuth: false, offline: Boolean(action.offline) }
    case 'setData':
      return { ...state, data: action.data, offline: false }
    case 'offline':
      return { ...state, offline: true }
    case 'filters':
      return { ...state, filters: { ...state.filters, ...action.patch } }
    case 'authRequired':
      return { ...state, data: null, loading: false, needsAuth: true, offline: false }
    case 'error':
      return { ...state, loading: false, offline: false }
    default:
      return state
  }
}
