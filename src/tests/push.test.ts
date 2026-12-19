// src/tests/push.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { resolvePublic } from '../../server/extractor/guard'
import { addNotice } from '../../server/notify/notices'
import { parseSubscription } from '../../server/notify/pushRules'
import { createSeed } from '../../server/store/seed'

vi.mock('../../server/extractor/guard', () => ({
  resolvePublic: vi.fn(async (url: string | URL) => {
    const target = new URL(url)
    return { url: target, host: target.hostname, address: '8.8.8.8', port: 443 }
  }),
}))
vi.mock('web-push', () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }))

const KEY = 'A'.repeat(87)
const PRIVATE = 'privada-de-prueba-no-debe-salir'
const sub = (endpoint: string, key = KEY) => ({ endpoint, keys: { p256dh: key, auth: KEY } })

let db: Db
let push: typeof import('../../server/notify/push')
let webpush: { setVapidDetails: ReturnType<typeof vi.fn>; sendNotification: ReturnType<typeof vi.fn> }

beforeEach(async () => {
  db = await openDb('memory://')
  await importState(db, createSeed())
  process.env.VAPID_PUBLIC_KEY = 'publica-de-prueba'
  process.env.VAPID_PRIVATE_KEY = PRIVATE
  process.env.VAPID_SUBJECT = 'mailto:test@example.com'
  vi.clearAllMocks()
  vi.mocked(resolvePublic).mockImplementation(async (url: string | URL) => {
    const target = new URL(url); return { url: target, host: target.hostname, address: '8.8.8.8', port: 443 }
  })
  push = await import('../../server/notify/push')
  webpush = (await import('web-push')) as unknown as typeof webpush
})

afterEach(async () => {
  delete process.env.VAPID_PUBLIC_KEY
  delete process.env.VAPID_PRIVATE_KEY
  delete process.env.VAPID_SUBJECT
  await db.close()
})

describe('parseSubscription', () => {
  it('acepta HTTPS y localhost con claves base64url válidas', () => {
    expect(parseSubscription(sub('https://push.example/a'))).toEqual(sub('https://push.example/a'))
    expect(parseSubscription(sub('http://localhost:3000/x'))).not.toBeNull()
  })

  it('rechaza esquemas, longitudes y claves inválidas', () => {
    const bad = [sub('http://push.example/a'), sub('file:///etc/passwd'), sub(`https://push.example/${'a'.repeat(1000)}`),
      sub('https://push.example/a', 'corta'), sub('https://push.example/a', `${'A'.repeat(20)}+/`),
      { endpoint: 'https://push.example/a' }, null, 'texto']
    for (const raw of bad) expect(parseSubscription(raw)).toBeNull()
  })
})

describe('suscripciones', () => {
  it('inserta y actualiza la misma suscripción sin duplicar', async () => {
    await push.saveSubscription(db, sub('https://push.example/a'), 'Navegador 1')
    await db.query("update push_subscriptions set failures = 4 where endpoint = 'https://push.example/a'")
    await push.saveSubscription(db, sub('https://push.example/a', 'B'.repeat(87)), 'Navegador 2')
    const rows = await db.query<{ p256dh: string; auth: string; user_agent: string; failures: number }>('select * from push_subscriptions')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ p256dh: 'B'.repeat(87), auth: KEY, user_agent: 'Navegador 2', failures: 0 })
  })

  it('rechaza endpoints privados y permite máximo 20 dispositivos', async () => {
    vi.mocked(resolvePublic).mockRejectedValueOnce(new Error('host_not_allowed'))
    await expect(push.saveSubscription(db, sub('https://push.example/privado'), '')).rejects.toThrow('host_not_allowed')
    for (let i = 0; i < 20; i += 1) await push.saveSubscription(db, sub(`https://push.example/${i}`), 'Navegador')
    await expect(push.saveSubscription(db, sub('https://push.example/21'), 'Navegador')).rejects.toThrow('too_many_subscriptions')
    expect(await push.listSubscriptions(db)).toHaveLength(20)
  })
})

describe('sendPush', () => {
  it('no consulta ni envía si faltan las claves VAPID', async () => {
    await db.query('insert into push_subscriptions (endpoint, p256dh, auth) values ($1, $2, $3)', ['https://push.example/a', KEY, KEY])
    delete process.env.VAPID_PUBLIC_KEY
    delete process.env.VAPID_PRIVATE_KEY
    expect(push.pushEnabled()).toBe(false)
    const spy = vi.spyOn(db, 'query')
    await push.sendPush(db, { itemId: null, kind: 'price_drop', title: 'T', body: 'B' })
    expect(spy).not.toHaveBeenCalled()
    expect(webpush.sendNotification).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('envía, actualiza last_ok_at y recorta el payload', async () => {
    await push.saveSubscription(db, sub('https://push.example/a'), 'Navegador')
    webpush.sendNotification.mockResolvedValue({ statusCode: 201 })
    const itemId = '123e4567-e89b-12d3-a456-426614174000'
    await push.sendPush(db, { itemId, kind: 'price_drop', title: 'T'.repeat(150), body: 'B'.repeat(250) })
    expect(webpush.setVapidDetails).toHaveBeenCalledWith('mailto:test@example.com', 'publica-de-prueba', PRIVATE)
    expect(webpush.sendNotification).toHaveBeenCalledWith(
      { endpoint: 'https://push.example/a', keys: { p256dh: KEY, auth: KEY } },
      JSON.stringify({ title: 'T'.repeat(120), body: 'B'.repeat(200), itemId, tag: 'price_drop' }),
      { TTL: 3600 },
    )
    const [row] = await db.query<{ last_ok_at: unknown; failures: number }>('select last_ok_at, failures from push_subscriptions')
    expect(row.last_ok_at).not.toBeNull()
    expect(Number(row.failures)).toBe(0)
  })

  it('borra la suscripción ante 404 o 410', async () => {
    await push.saveSubscription(db, sub('https://push.example/gone'), 'Navegador')
    webpush.sendNotification.mockRejectedValueOnce(Object.assign(new Error('gone'), { statusCode: 410 }))
    await push.sendPush(db, { itemId: null, kind: 'info', title: 'T', body: 'B' })
    expect(await push.listSubscriptions(db)).toHaveLength(0)
  })

  it('cuenta fallos, borra al quinto y nunca registra claves', async () => {
    await push.saveSubscription(db, sub('https://push.example/falla'), 'Navegador')
    webpush.sendNotification.mockRejectedValue(Object.assign(new Error('error interno'), { statusCode: 500 }))
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    for (let i = 1; i <= 4; i += 1) {
      await push.sendPush(db, { itemId: null, kind: 'info', title: 'T', body: 'B' })
      expect(Number((await push.listSubscriptions(db))[0]?.failures)).toBe(i)
    }
    await push.sendPush(db, { itemId: null, kind: 'info', title: 'T', body: 'B' })
    expect(await push.listSubscriptions(db)).toHaveLength(0)
    const logged = JSON.stringify(errors.mock.calls)
    expect(logged).not.toContain(PRIVATE)
    expect(logged).not.toContain(KEY)
    errors.mockRestore()
  })
})

describe('addNotice', () => {
  it('dispara el envío sin bloquear y respeta el dedupe', async () => {
    await push.saveSubscription(db, sub('https://push.example/a'), 'Navegador')
    webpush.sendNotification.mockResolvedValue({ statusCode: 201 })
    const notice = { itemId: null, kind: 'price_drop' as const, title: 'Bajó', body: 'Ahora cuesta menos' }
    expect(await addNotice(db, notice)).toBe(true)
    await vi.waitFor(() => expect(webpush.sendNotification).toHaveBeenCalledTimes(1))
    expect(webpush.sendNotification.mock.calls[0]?.[1]).toContain('Bajó')
    expect(await addNotice(db, notice)).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(webpush.sendNotification).toHaveBeenCalledTimes(1)
  })
})
