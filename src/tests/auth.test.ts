// src/tests/auth.test.ts
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.DATABASE_URL = 'memory://'
process.env.WISHLIST_PIN = 'una clave de prueba larga'
process.env.TOTP_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
process.env.SMTP_USER = ''

const totp = await import('../../server/auth/totp')
const { createApp } = await import('../../server/app')
const { getDb } = await import('../../server/db/client')
const { bootstrap } = await import('../../server/db/bootstrap')

let server: Server
let base = ''

beforeAll(async () => {
  await bootstrap(await getDb())
  server = createApp().listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  server.close()
  await (await getDb()).close()
})

function code(offset = 0): string {
  return totp.codeAt(totp.base32Decode(process.env.TOTP_SECRET ?? ''), totp.currentStep() + offset)
}

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
}

describe('TOTP', () => {
  it('cumple el vector de prueba del RFC 6238', () => {
    expect(totp.codeAt(Buffer.from('12345678901234567890'), 1, 8)).toBe('94287082')
    expect(totp.base32Decode(totp.base32Encode(Buffer.from('hola mundo'))).toString()).toBe('hola mundo')
  })
})

describe('acceso', () => {
  it('protege los datos y exige clave y código', async () => {
    expect((await fetch(`${base}/api/state`)).status).toBe(401)
    expect((await fetch(`${base}/uploads/x.png`)).status).toBe(401)
    expect((await post('/api/auth', { pin: 'otra', code: code() }, { 'X-Forwarded-For': '10.0.0.1' })).status).toBe(401)
    expect((await post('/api/auth', { pin: process.env.WISHLIST_PIN, code: '000000' }, { 'X-Forwarded-For': '10.0.0.1' })).status).toBe(401)
  })

  it('entra con clave y código, y no acepta el mismo código dos veces', async () => {
    const valid = code()
    const ok = await post('/api/auth', { pin: process.env.WISHLIST_PIN, code: valid }, { 'X-Forwarded-For': '10.0.0.2' })
    expect(ok.status).toBe(200)
    const cookie = (ok.headers.get('set-cookie') ?? '').split(';')[0]
    expect(ok.headers.get('set-cookie')).toMatch(/SameSite=Strict/i)
    expect((await fetch(`${base}/api/state`, { headers: { cookie } })).status).toBe(200)
    expect((await fetch(`${base}/api/push/config`)).status).toBe(401)
    expect((await post('/api/push/subscribe', { subscription: {} })).status).toBe(401)
    expect((await post('/api/push/unsubscribe', { endpoint: 'https://push.example/a' })).status).toBe(401)
    const pushConfig = await (await fetch(`${base}/api/push/config`, { headers: { cookie } })).json() as Record<string, unknown>
    expect(Object.keys(pushConfig).sort()).toEqual(['enabled', 'publicKey'])
    if (process.env.VAPID_PRIVATE_KEY) expect(JSON.stringify(pushConfig)).not.toContain(process.env.VAPID_PRIVATE_KEY)
    const replay = await post('/api/auth', { pin: process.env.WISHLIST_PIN, code: valid }, { 'X-Forwarded-For': '10.0.0.2' })
    expect(replay.status).toBe(401)

    const foreign = await post('/api/items', { name: 'x' }, { cookie, Origin: 'https://sitio-malo.com' })
    expect(foreign.status).toBe(403)

    const page = await fetch(`${base}/api/health`)
    expect(page.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
    expect(page.headers.get('x-frame-options')).toBe('DENY')

    const sessions = await (await fetch(`${base}/api/sessions`, { headers: { cookie } })).json() as Array<{ current: boolean }>
    expect(sessions.some((session) => session.current)).toBe(true)
    const notices = await (await fetch(`${base}/api/notifications`, { headers: { cookie } })).json() as { notices: Array<{ kind: string }> }
    expect(notices.notices.some((notice) => notice.kind === 'login')).toBe(true)

    expect((await post('/api/sessions/revoke-all', {}, { cookie })).status).toBe(200)
    expect((await fetch(`${base}/api/state`, { headers: { cookie } })).status).toBe(401)
  })

  it('bloquea tras 5 intentos fallidos aunque el servidor se reinicie', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await post('/api/auth', { pin: 'mala', code: '123456' }, { 'X-Forwarded-For': '10.0.0.9' })
    }
    const locked = await post('/api/auth', { pin: process.env.WISHLIST_PIN, code: code(1) }, { 'X-Forwarded-For': '10.0.0.9' })
    expect(locked.status).toBe(429)
    const db = await getDb()
    const rows = await db.query<{ count: number }>("select count from login_attempts where key = '10.0.0.9'")
    expect(Number(rows[0]?.count)).toBeGreaterThanOrEqual(5)
    const security = await db.query("select 1 from notifications where kind = 'security'")
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(security.length + (await db.query("select 1 from notifications where kind = 'security'")).length).toBeGreaterThan(0)
  })
})
