// src/lib/api.ts
import type { Item, Notice, OfferView, PreviewResult, PricePoint, Settings, State } from '../types'

export class AuthError extends Error {
  constructor() {
    super('unauthorized')
  }
}

export interface NewCategory {
  name: string
  color: string
}

export type ItemPayload = Partial<Item> & { newCategory?: NewCategory }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (response.status === 401) throw new AuthError()
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string }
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

export const getHistory = (id: string) => request<PricePoint[]>(`/api/items/${id}/history`)

export const getOffers = (id: string) => request<OfferView[]>(`/api/items/${id}/offers`)

export const refreshItem = (id: string) =>
  request<{ summary: { changed: number; notices: number; failed: number }; state: State }>(`/api/items/${id}/refresh`, { method: 'POST' })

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
  summary: { checked: number; changed: number; failed: number; notices: number } | null
  error: string
}

export const getRefreshAll = () => request<RefreshStatus>('/api/refresh-all')

export async function startRefreshAll(): Promise<RefreshStatus> {
  const response = await fetch('/api/refresh-all', { method: 'POST' })
  if (response.status === 401) throw new AuthError()
  if (response.status === 404) throw new Error('outdated_server')
  if (!response.ok && response.status !== 409) throw new Error(`http_${response.status}`)
  return (await response.json()) as RefreshStatus
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('image', file)
  const response = await fetch('/api/upload', { method: 'POST', body: form })
  if (!response.ok) throw new Error('upload_failed')
  const data = (await response.json()) as { path: string }
  return data.path
}
