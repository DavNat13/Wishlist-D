// src/tests/compare-route.test.ts
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { RunSummary } from '../../server/market/tracker'

process.env.DATABASE_URL = 'memory://'
process.env.WISHLIST_PIN = 'una clave de prueba larga'
process.env.TOTP_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
process.env.SMTP_USER = ''

const tracker = vi.hoisted(() => ({ run: vi.fn() }))
vi.mock('../../server/market/tracker', () => ({ runTracker: tracker.run }))
vi.mock('../../server/notify/email', () => ({ sendDigest: vi.fn(async () => undefined) }))

const totp = await import('../../server/auth/totp')
const { createApp } = await import('../../server/app')
const { getDb } = await import('../../server/db/client')
const { bootstrap } = await import('../../server/db/bootstrap')

const summary: RunSummary = { checked: 1, changed: 1, failed: 0, notices: 0, warnings: 0 }
let server: Server
let base = ''
let cookie = ''
let itemId = ''

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie, ...headers },
    body: JSON.stringify(body),
  })
}

beforeAll(async () => {
  await bootstrap(await getDb())
  server = createApp().listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const code = totp.codeAt(totp.base32Decode(process.env.TOTP_SECRET ?? ''), totp.currentStep())
  const login = await fetch(`${base}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.44' },
    body: JSON.stringify({ pin: process.env.WISHLIST_PIN, code }),
  })
  expect(login.status).toBe(200)
  cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
  const created = await post('/api/items', { name: 'Camisa de prueba', url: 'https://tienda.cl/p/9', price: 12000 })
  expect(created.status).toBe(200)
  const state = await created.json() as { items: Array<{ id: string; name: string }> }
  itemId = state.items.find((item) => item.name === 'Camisa de prueba')!.id
})

afterEach(() => {
  tracker.run.mockReset()
})

afterAll(async () => {
  server.close()
  await (await getDb()).close()
})

describe('POST /api/items/:id/compare', () => {
  it('compara y devuelve summary y state autenticado', async () => {
    tracker.run.mockResolvedValue(summary)
    const response = await post(`/api/items/${itemId}/compare`, {})
    expect(response.status).toBe(200)
    const body = await response.json() as { summary: RunSummary; state: { items: Array<{ id: string }> } }
    expect(body.summary).toEqual(summary)
    expect(body.state.items.some((item) => item.id === itemId)).toBe(true)
  })

  it('responde 409 si el ítem ya se está comparando', async () => {
    let release: (value: RunSummary) => void = () => undefined
    tracker.run.mockImplementationOnce(() => new Promise<RunSummary>((resolve) => { release = resolve }))
    const first = post(`/api/items/${itemId}/compare`, {})
    await vi.waitFor(() => expect(tracker.run).toHaveBeenCalledTimes(1))
    const second = await post(`/api/items/${itemId}/refresh`, {})
    expect(second.status).toBe(409)
    expect(await second.json()).toEqual({ error: 'already_running' })
    release(summary)
    expect((await first).status).toBe(200)
  })

  it('libera el bloqueo tras un fallo para permitir refresh', async () => {
    tracker.run.mockRejectedValueOnce(new Error('Tracker caído')).mockResolvedValueOnce(summary)
    expect((await post(`/api/items/${itemId}/compare`, {})).status).toBe(500)
    expect((await post(`/api/items/${itemId}/refresh`, {})).status).toBe(200)
  })

  it('responde 404 si el ítem no existe', async () => {
    const response = await post('/api/items/00000000-0000-0000-0000-000000000000/compare', {})
    expect(response.status).toBe(404)
  })

  it('exige sesión y bloquea otro origen', async () => {
    expect((await fetch(`${base}/api/items/${itemId}/compare`, { method: 'POST' })).status).toBe(401)
    const foreign = await post(`/api/items/${itemId}/compare`, {}, { Origin: 'https://sitio-malo.com' })
    expect(foreign.status).toBe(403)
  })
})
