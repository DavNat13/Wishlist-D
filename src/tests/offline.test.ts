// src/tests/offline.test.ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as api from '../lib/api'
import { initialState, reducer } from '../context/reducer'
import type { State } from '../types'

const data: State = { version: 1, items: [], settings: { currency: 'CLP', monthlyBudget: 0, theme: 'light', categories: [] } }
afterEach(() => { vi.unstubAllGlobals(); api.setOffline(false) })

describe('consulta sin conexión', () => {
  it('marca caché offline y limpia datos privados al pedir autenticación', () => {
    const state = reducer(initialState, { type: 'loaded', data, offline: true })
    expect(state.offline).toBe(true)
    expect(reducer(state, { type: 'setData', data }).offline).toBe(false)
    expect(reducer(state, { type: 'error' }).offline).toBe(false)
    expect(reducer(state, { type: 'authRequired' })).toMatchObject({ offline: false, data: null, needsAuth: true })
  })
  it.each(['request', 'refresh', 'upload'])('borra la caché en 401 por %s', async (kind) => {
    const values = new Map([['wl-state-cache', 'private']])
    vi.stubGlobal('localStorage', { removeItem: (key: string) => values.delete(key) })
    vi.stubGlobal('fetch', async () => new Response('', { status: 401 }))
    const call = kind === 'request' ? api.getState() : kind === 'refresh' ? api.startRefreshAll() : api.uploadImage(new File(['x'], 'x.png'))
    await expect(call).rejects.toBeInstanceOf(api.AuthError)
    expect(values.has('wl-state-cache')).toBe(false)
  })
  it.each([true, false])('bloquea escrituras sin enviar peticiones (estado offline %s)', async (offline) => {
    api.setOffline(offline)
    vi.stubGlobal('navigator', { onLine: offline })
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    for (const call of [() => api.createItem({}), () => api.startRefreshAll(), () => api.uploadImage(new File(['x'], 'x.png'))]) {
      await expect(call()).rejects.toThrow('Sin conexión')
    }
    expect(fetch).not.toHaveBeenCalled()
  })
})
