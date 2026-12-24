// src/lib/api.ts
import type { Item, Notice, OfferView, PreviewCompare, PreviewResult, PricePoint, ProductType, SearchResponse, Settings, Spec, State } from '../types'
import { browserStorage, clearStateCache } from './cache'
let offline = false
export function setOffline(value: boolean): void { offline = value }
function checkWrite(): void {
  if (offline || globalThis.navigator?.onLine === false) throw new Error('Sin conexión · solo lectura')
}
function checkAuth(response: Response): void {
  if (response.status !== 401) return
  clearStateCache(browserStorage())
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('wl:auth-required'))
  throw new AuthError()
}
export class AuthError extends Error {
  constructor() {
    super('unauthorized')
  }
}
export class DuplicateError extends Error {
  constructor(public itemId: string, public itemName: string) {
    super('duplicate')
  }
}
export interface NewCategory {
  name: string
  color: string
}
export type ItemPayload = Partial<Item> & { newCategory?: NewCategory; allowDuplicate?: boolean }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (init?.method && init.method !== 'GET') checkWrite()
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  checkAuth(response)
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string; itemId?: string; name?: string }
    if (response.status === 409 && data.error === 'duplicate') {
      throw new DuplicateError(String(data.itemId ?? ''), String(data.name ?? ''))
    }
    throw new Error(data.error ?? `http_${response.status}`)
  }
  return response.json() as Promise<T>
}

export const getState = () => request<State>('/api/state')
export const login = (pin: string, code: string) =>
  request<{ ok: boolean }>('/api/auth', { method: 'POST', body: JSON.stringify({ pin, code }) })

export const getAuthConfig = () => request<{ totp: boolean }>('/api/auth/config')
export interface SessionView {
  id: string
  createdAt: string
  lastSeen: string
  device: string
  ip: string
  current: boolean
}

export const getSessions = () => request<SessionView[]>('/api/sessions')

export const revokeAllSessions = () => request<{ closed: number }>('/api/sessions/revoke-all', { method: 'POST' })

export const logout = () => request<{ ok: boolean }>('/api/logout', { method: 'POST' })

export const createItem = (item: ItemPayload) =>
  request<State>('/api/items', { method: 'POST', body: JSON.stringify(item) })

export const updateItem = (id: string, patch: ItemPayload) =>
  request<State>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(patch) })

export const deleteItem = (id: string) =>
  request<State>(`/api/items/${id}`, { method: 'DELETE' })

export const saveSettings = (patch: Partial<Settings>) =>
  request<State>('/api/settings', { method: 'PUT', body: JSON.stringify(patch) })

export const preview = (url: string) =>
  request<PreviewResult>('/api/preview', { method: 'POST', body: JSON.stringify({ url }) })

export interface ProductHint {
  url?: string
  store?: string
  specs?: Spec[]
  brand?: string
}

export const comparePreview = (input: { name: string; productType: ProductType; marketRef?: string } & ProductHint) =>
  request<PreviewCompare>('/api/preview/compare', { method: 'POST', body: JSON.stringify(input) })
export const searchProducts = (input: { name: string; productType?: ProductType; exact?: boolean } & ProductHint) =>
  request<SearchResponse>('/api/preview/search', { method: 'POST', body: JSON.stringify(input) })
export const getHistory = (id: string) => request<PricePoint[]>(`/api/items/${id}/history`)

export const getOffers = (id: string) => request<OfferView[]>(`/api/items/${id}/offers`)

type RefreshResult = { summary: { changed: number; notices: number; failed: number; warnings?: number }; state: State }
export const refreshItem = (id: string) =>
  request<RefreshResult>(`/api/items/${id}/refresh`, { method: 'POST' })
export const compareItem = (id: string) =>
  request<RefreshResult>(`/api/items/${id}/compare`, { method: 'POST' })

export interface NoticeList {
  notices: Notice[]
  unread: number
}

export const getNotices = () => request<NoticeList>('/api/notifications')

export const readNotices = (ids: number[] | 'all') =>
  request<NoticeList>('/api/notifications/read', { method: 'POST', body: JSON.stringify({ ids }) })

export interface RefreshStatus {
  running: boolean
  done: number
  total: number
  finishedAt: string | null
  summary: { checked: number; changed: number; failed: number; notices: number; warnings: number } | null
  error: string
}

export const getRefreshAll = () => request<RefreshStatus>('/api/refresh-all')

export async function startRefreshAll(): Promise<RefreshStatus> {
  checkWrite()
  const response = await fetch('/api/refresh-all', { method: 'POST' })
  checkAuth(response)
  if (response.status === 404) throw new Error('outdated_server')
  if (!response.ok && response.status !== 409) throw new Error(`http_${response.status}`)
  return (await response.json()) as RefreshStatus
}

export async function uploadImage(file: File): Promise<string> {
  checkWrite()
  const form = new FormData()
  form.append('image', file)
  const response = await fetch('/api/upload', { method: 'POST', body: form })
  checkAuth(response)
  if (!response.ok) throw new Error('upload_failed')
  const data = (await response.json()) as { path: string }
  return data.path
}

export const getPushConfig = () => request<{ enabled: boolean; publicKey: string }>('/api/push/config')
export const pushSubscribe = (subscription: unknown) =>
  request<{ ok: boolean }>('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ subscription }) })
export const pushUnsubscribe = (endpoint: string) =>
  request<{ ok: boolean }>('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint }) })

