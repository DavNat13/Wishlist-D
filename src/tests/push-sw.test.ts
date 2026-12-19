// src/tests/push-sw.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('workbox-precaching', () => ({
  cleanupOutdatedCaches: vi.fn(),
  createHandlerBoundToURL: vi.fn(() => () => undefined),
  precacheAndRoute: vi.fn(),
}))
vi.mock('workbox-routing', () => ({
  NavigationRoute: class {
    constructor(public handler: unknown, public options?: unknown) {}
  },
  registerRoute: vi.fn(),
}))
vi.mock('workbox-core', () => ({ clientsClaim: vi.fn() }))

type Listener = (event: unknown) => void

interface FakeClient {
  url: string
  focus: ReturnType<typeof vi.fn>
  postMessage: ReturnType<typeof vi.fn>
}

async function loadSw(clients: FakeClient[] = []) {
  const listeners = new Map<string, Listener>()
  const waits: Array<Promise<unknown>> = []
  const scope = {
    __WB_MANIFEST: [],
    location: { origin: 'https://wishlist.example' },
    clients: {
      matchAll: vi.fn(async () => clients),
      openWindow: vi.fn(async () => undefined),
    },
    registration: { showNotification: vi.fn(async () => undefined) },
    skipWaiting: vi.fn(async () => undefined),
    addEventListener: vi.fn((type: string, listener: Listener) => listeners.set(type, listener)),
  }
  vi.stubGlobal('self', scope)
  vi.resetModules()
  await import('../sw')
  function fire(type: string, event: Record<string, unknown>) {
    const listener = listeners.get(type)
    expect(listener).toBeTypeOf('function')
    listener?.({ ...event, waitUntil: (promise: Promise<unknown>) => waits.push(promise) })
  }
  async function flush() {
    await Promise.all(waits.splice(0))
  }
  return { scope, fire, flush }
}

function client(url: string): FakeClient {
  return { url, focus: vi.fn(async () => undefined), postMessage: vi.fn() }
}

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('service worker push', () => {
  it('muestra la notificación con el contenido recibido', async () => {
    const { scope, fire, flush } = await loadSw()
    const itemId = '123e4567-e89b-12d3-a456-426614174000'
    fire('push', {
      data: { json: () => ({ title: 'Bajó de precio', body: 'Audífonos a $19.990', itemId, tag: 'price_drop' }) },
    })
    await flush()
    expect(scope.registration.showNotification).toHaveBeenCalledWith('Bajó de precio', expect.objectContaining({
      body: 'Audífonos a $19.990',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'price_drop',
      data: { url: '/', itemId },
    }))
  })

  it('usa valores por defecto y recorta textos largos si el payload es inválido', async () => {
    const { scope, fire, flush } = await loadSw()
    fire('push', { data: { json: () => { throw new Error('bad json') } } })
    await flush()
    expect(scope.registration.showNotification).toHaveBeenLastCalledWith('Wishlist-D', expect.objectContaining({
      body: 'Tienes novedades en tu lista.',
      tag: 'wishlist',
      data: { url: '/', itemId: '' },
    }))
    fire('push', { data: { json: () => ({ title: 'x'.repeat(200), body: 'y'.repeat(400), itemId: 'no-uuid' }) } })
    await flush()
    expect(scope.registration.showNotification).toHaveBeenLastCalledWith('x'.repeat(120), expect.objectContaining({
      body: 'y'.repeat(300),
      data: { url: '/', itemId: '' },
    }))
  })

  it('enfoca un cliente del mismo origen y le envía wl-open-item', async () => {
    const itemId = '123e4567-e89b-12d3-a456-426614174000'
    const foreign = client('https://otro.example/lista')
    const own = client('https://wishlist.example/')
    const { scope, fire, flush } = await loadSw([foreign, own])
    const close = vi.fn()
    fire('notificationclick', { notification: { close, data: { url: '/', itemId } } })
    await flush()
    expect(close).toHaveBeenCalled()
    expect(foreign.postMessage).not.toHaveBeenCalled()
    expect(foreign.focus).not.toHaveBeenCalled()
    expect(own.postMessage).toHaveBeenCalledWith({ type: 'wl-open-item', itemId })
    expect(own.focus).toHaveBeenCalled()
    expect(scope.clients.openWindow).not.toHaveBeenCalled()
  })

  it('abre una ventana del mismo origen y bloquea URLs externas', async () => {
    const itemId = '123e4567-e89b-12d3-a456-426614174000'
    const first = await loadSw([])
    first.fire('notificationclick', { notification: { close: vi.fn(), data: { itemId } } })
    await first.flush()
    expect(first.scope.clients.openWindow).toHaveBeenCalledWith(`/?item=${itemId}`)

    const second = await loadSw([])
    second.fire('notificationclick', { notification: { close: vi.fn(), data: { url: '/item/1?x=1&y=2' } } })
    await second.flush()
    expect(second.scope.clients.openWindow).toHaveBeenCalledWith('/item/1?x=1&y=2')

    const third = await loadSw([])
    third.fire('notificationclick', { notification: { close: vi.fn(), data: { url: 'https://malo.example/x' } } })
    await third.flush()
    expect(third.scope.clients.openWindow).toHaveBeenCalledWith('/')

    const fourth = await loadSw([])
    fourth.fire('notificationclick', { notification: { close: vi.fn(), data: { url: '//malo.example/x' } } })
    await fourth.flush()
    expect(fourth.scope.clients.openWindow).toHaveBeenCalledWith('/')
  })
})
