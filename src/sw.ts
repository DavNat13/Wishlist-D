// src/sw.ts
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'
import type { SwNotificationClickEvent, SwPushEvent, SwScope } from './lib/swScope'

const scope = self as unknown as SwScope

precacheAndRoute(scope.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api/, /^\/uploads/] }))
scope.skipWaiting()
clientsClaim()

function safePath(value: unknown): string {
  return typeof value === 'string' && /^\/(?!\/)[\w\-/?=&%.]*$/.test(value) ? value : '/'
}

function safeId(value: unknown): string {
  return typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value) ? value : ''
}

async function onPush(event: SwPushEvent) {
  let payload: Record<string, unknown> = {}
  try { payload = (event.data?.json() ?? {}) as Record<string, unknown> } catch { payload = {} }
  const title = typeof payload.title === 'string' && payload.title ? payload.title.slice(0, 120) : 'Wishlist-D'
  const body = typeof payload.body === 'string' ? payload.body.slice(0, 300) : 'Tienes novedades en tu lista.'
  const itemId = safeId(payload.itemId)
  await scope.registration.showNotification(title, {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: typeof payload.tag === 'string' ? payload.tag.slice(0, 40) : 'wishlist',
    data: { url: '/', itemId },
  })
}

async function onClick(event: SwNotificationClickEvent) {
  event.notification.close()
  const itemId = safeId(event.notification.data?.itemId)
  const target = itemId ? `/?item=${itemId}` : safePath(event.notification.data?.url)
  const list = await scope.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const client of list) {
    if (new URL(client.url).origin === scope.location.origin) {
      if (itemId) client.postMessage({ type: 'wl-open-item', itemId })
      await client.focus()
      return
    }
  }
  await scope.clients.openWindow(target)
}

scope.addEventListener('push', ((event: SwPushEvent) => event.waitUntil(onPush(event))) as (event: never) => void)
scope.addEventListener('notificationclick', ((event: SwNotificationClickEvent) => event.waitUntil(onClick(event))) as (event: never) => void)
