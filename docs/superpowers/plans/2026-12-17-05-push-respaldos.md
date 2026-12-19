# Plan 05 — Web Push y verificación de respaldos

> Requiere Plan 01 integrado (tabla `push_subscriptions`, columnas e índices ya creados). Diseño: `docs/superpowers/specs/2026-12-17-wishlist-mejoras-design.md`.
> Al terminar: notificaciones push en celular/escritorio con el correo como respaldo, y respaldos cifrados verificados automáticamente en CI.

## Tarea 1 — Service worker propio (precache + push)

**Dependencias:** `npm i web-push` y `npm i -D @types/web-push workbox-core workbox-precaching workbox-routing`.

**Archivo nuevo:** `src/lib/swScope.ts` — tipos mínimos para no usar directivas `///` (el check-lines prohíbe comentarios desde la línea 2 y el tsconfig usa lib DOM, no webworker):

```ts
export interface SwClient {
  url: string
  focus: () => Promise<unknown>
  postMessage: (message: unknown) => void
}

export interface SwPushEvent {
  data?: { json: () => unknown }
  waitUntil: (promise: Promise<unknown>) => void
}

export interface SwNotificationClickEvent {
  notification: { close: () => void; data?: { url?: unknown; itemId?: unknown } }
  waitUntil: (promise: Promise<unknown>) => void
}

export interface SwScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
  location: { origin: string }
  clients: { matchAll: (options: { type: string; includeUncontrolled: boolean }) => Promise<SwClient[]>; openWindow: (url: string) => Promise<unknown> }
  registration: { showNotification: (title: string, options: NotificationOptions) => Promise<void> }
  skipWaiting: () => Promise<void>
  addEventListener: (type: string, listener: (event: never) => void) => void
}
```

**Archivo nuevo:** `src/sw.ts` (sin comentarios desde la línea 2)

```ts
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
    body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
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
```

**Archivo:** `vite.config.ts`

- `VitePWA`:
  - `strategies: 'injectManifest'`, `srcDir: 'src'`, `filename: 'sw.ts'`.
  - Quitar `workbox: { globPatterns, navigateFallback, navigateFallbackDenylist }` y reemplazar por `injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg}'] }`.
  - Mantener `registerType: 'autoUpdate'`, manifest (con `share_target` del Plan 04) e iconos.
- Nota: `src/sw.ts` usa APIs de service worker; si `tsc` se queja por lib DOM, agregar `"WebWorker"` no es compatible con DOM en el mismo tsconfig: mantener los tipos mínimos de `swScope.ts` y evitar tipos nativos de SW en `src/sw.ts`.

**Archivo:** `src/App.tsx`

- Efecto que escucha mensajes del service worker:
  ```ts
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; itemId?: unknown } | null
      if (data?.type === 'wl-open-item' && typeof data.itemId === 'string') setDetailId(data.itemId)
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [])
  ```
- Tras cargar `data`, procesar `?item=<uuid>` (validar con `/^[0-9a-f-]{36}$/i`) una sola vez: si el ítem existe en `data.items`, `setDetailId(id)`; limpiar con `history.replaceState({}, '', '/')`. Si no existe, ignorar.
- Coordinar con el efecto de share del Plan 04: ambos efectos corren una vez cuando hay `data`; no interferir entre sí (el de share solo actúa si `readShare` devuelve URL; limpiar la URL solo cuando corresponda).

## Tarea 2 — Servidor de suscripciones y envío

**Archivo:** `server/config.ts`

```ts
export const vapid = {
  publicKey: env.VAPID_PUBLIC_KEY ?? '',
  privateKey: env.VAPID_PRIVATE_KEY ?? '',
  subject: env.VAPID_SUBJECT ?? `mailto:${env.NOTIFY_EMAIL ?? env.SMTP_USER ?? 'wishlist@localhost'}`,
}
```

**Archivo nuevo:** `server/notify/pushRules.ts`

```ts
export interface PushSubscriptionInput {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export function parseSubscription(raw: unknown): PushSubscriptionInput | null {
  const data = raw as Partial<PushSubscriptionInput> | null
  const endpoint = typeof data?.endpoint === 'string' ? data.endpoint.trim() : ''
  const p256dh = typeof data?.keys?.p256dh === 'string' ? data.keys.p256dh : ''
  const auth = typeof data?.keys?.auth === 'string' ? data.keys.auth : ''
  if (!endpoint || endpoint.length > 1000) return null
  if (!/^https:\/\//i.test(endpoint) && !/^http:\/\/localhost(:\d+)?\//i.test(endpoint)) return null
  if (!/^[A-Za-z0-9_-]{16,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,200}$/.test(auth)) return null
  return { endpoint, keys: { p256dh, auth } }
}
```

**Archivo nuevo:** `server/notify/push.ts`

- `pushEnabled()`: `Boolean(vapid.publicKey && vapid.privateKey)` (leer `vapid` en cada llamada, no capturar al importar).
- `listSubscriptions(db)`: `select endpoint, p256dh, auth, failures from push_subscriptions`.
- `saveSubscription(db, sub: PushSubscriptionInput, userAgent: string)`:
  - Validar endpoint con `await resolvePublic(sub.endpoint)` (rechaza hosts privados/puertos raros); si falla, lanzar `host_not_allowed`.
  - Contar suscripciones; si ya existe el endpoint, upsert (`on conflict (endpoint) do update set p256dh, auth, user_agent, failures = 0`). Si es nueva y ya hay 20, lanzar `too_many_subscriptions`.
- `removeSubscription(db, endpoint)`: `delete from push_subscriptions where endpoint = $1` (endpoint validado como string ≤1000).
- `sendPush(db, notice: { itemId: string | null; kind: string; title: string; body: string })`:
  - Si `!pushEnabled()` → no hacer nada.
  - Cargar suscripciones; si no hay, salir.
  - `const webpush = (await import('web-push')).default`; `webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey)`.
  - Payload `JSON.stringify({ title: notice.title.slice(0, 120), body: notice.body.slice(0, 200), itemId: notice.itemId ?? '', tag: notice.kind })`.
  - Para cada suscripción: revalidar `await resolvePublic(subscription.endpoint)` (si falla, contar fallo); `await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, payload, { TTL: 3600 })`.
  - Éxito: `update push_subscriptions set last_ok_at = now(), failures = 0 where endpoint = $1`.
  - Error con `statusCode === 404 || statusCode === 410`: borrar suscripción. Otro error: `failures = failures + 1`; borrar si `failures >= 5`. Registrar solo el mensaje breve en `console.error`, nunca las claves.
- Rendimiento/seguridad: no bloquear la respuesta ni el bot; el llamador usa `.catch(...)`.

**Archivo:** `server/notify/notices.ts`

- En `addNotice`, después de insertar y antes de `return true`: `void sendPush(db, notice).catch((error: unknown) => console.error('push', error))`. Importar `sendPush`.
- No llamar push si `addNotice` devolvió `false` por dedupe.

**Archivo nuevo:** `server/routes/push.ts`

- `pushRouter`:
  - `GET /push/config`: `{ enabled: pushEnabled(), publicKey: pushEnabled() ? vapid.publicKey : '' }`.
  - `POST /push/subscribe`: `parseSubscription(req.body?.subscription ?? req.body)`; si `null` → `400 invalid_subscription`; `saveSubscription(db, sub, String(req.headers['user-agent'] ?? '').slice(0, 200))`; errores `host_not_allowed` → `400 endpoint_not_allowed`, `too_many_subscriptions` → `400 too_many_subscriptions`; éxito `{ ok: true }`.
  - `POST /push/unsubscribe`: `endpoint` string ≤1000 → borrar; `{ ok: true }`.

**Archivo:** `server/app.ts`

- Montar `app.use('/api', pushRouter)` después de `app.use('/api', requireAuth)` y de los routers existentes. Queda protegido por auth y `sameOriginOnly`.

**Archivos de entorno:** `.env.example`, `render.yaml`, `.github/workflows/bot.yml`

- `.env.example`: documentar `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (generar con `npx web-push generate-vapid-keys`; la privada es secreta) y `VAPID_SUBJECT` (`mailto:tu-correo`).
- `render.yaml`: agregar `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` con `sync: false` (las carga el usuario en Render).
- `bot.yml`: pasar los tres como secretos de Actions en el paso del bot.

**Tests nuevos:** `src/tests/push.test.ts`

- `parseSubscription`: acepta HTTPS con claves base64url válidas y `http://localhost:3000/x`; rechaza `http://` público, `file://`, endpoint >1000, clave corta o con caracteres inválidos, cuerpo sin `keys`.
- Con PGlite: `saveSubscription` inserta; segundo guardado del mismo endpoint actualiza claves sin duplicar filas; al llegar a 20 endpoints distintos lanza `too_many_subscriptions` (simular `resolvePublic` con `vi.mock` para no depender de DNS).
- `sendPush` sin claves VAPID no consulta ni envía nada (`pushEnabled()` falso).
- Con claves VAPID de prueba y `vi.mock('web-push')` + `vi.mock('../../server/extractor/guard')`: un envío exitoso actualiza `last_ok_at`; un error `{ statusCode: 410 }` elimina la suscripción; cinco errores 500 borran la suscripción al quinto. Limpiar variables de entorno en `afterEach`.

## Tarea 3 — Activar push desde la interfaz

**Archivo:** `src/lib/api.ts`

- `getPushConfig = () => request<{ enabled: boolean; publicKey: string }>('/api/push/config')`.
- `pushSubscribe = (subscription: unknown) => request<{ ok: boolean }>('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ subscription }) })`.
- `pushUnsubscribe = (endpoint: string) => request<{ ok: boolean }>('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint }) })`.

**Archivo nuevo:** `src/lib/push.ts`

- `export function urlBase64ToUint8Array(base64: string): Uint8Array` (conversión estándar con relleno `=` y `ArrayBuffer` de longitud fija; sin claves privadas).
- `export function pushSupported(): boolean` → `'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window`.

**Archivo nuevo:** `src/components/PushToggle/PushToggle.tsx` (+ estilos en `AccountMenu.css`)

- Estado: `'loading' | 'unsupported' | 'off' | 'on' | 'denied' | 'error'`.
- Al montar: si `!pushSupported()` → `unsupported`; si no, `getPushConfig()`: si `!enabled` → `unsupported`; si no, `navigator.serviceWorker.ready.then(reg => reg.pushManager.getSubscription())` → `on`/`off`; si `Notification.permission === 'denied'` → `denied`.
- Botón «Activar avisos en este dispositivo»:
  - `await Notification.requestPermission()`; si no es `'granted'` → `denied`.
  - `reg = await navigator.serviceWorker.ready`; `sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) })`; `await pushSubscribe(sub.toJSON())`; estado `on`; toast «Avisos activados».
- Botón «Desactivar en este dispositivo»: `sub = await reg.pushManager.getSubscription()`; si existe `await sub.unsubscribe()` y `await pushUnsubscribe(sub.endpoint)`; estado `off`.
- Errores: estado `error` con texto «No se pudieron activar los avisos»; no mostrar detalles técnicos.
- Texto informativo: «Los avisos llegan aunque la app esté cerrada. En iPhone requiere instalar la PWA en la pantalla de inicio.» (solo si `unsupported`/`off`).

**Archivo:** `src/components/Account/AccountMenu.tsx`

- Renderizar `<PushToggle />` dentro del panel, antes de `.account__actions`. Cuidar el límite de 150 líneas (si se pasa, extraer las sesiones a `SessionList.tsx`).

## Tarea 4 — Verificación de respaldos en CI

**Archivo nuevo:** `server/db/verify.ts`

```ts
import { openDb } from './client.js'
import { TABLES, writeTables } from './transfer.js'
import type { Dump } from './transfer.js'
import { open } from './vault.js'

export interface VerifySummary { items: number; tables: number; createdAt: string }

export async function verifySealed(file: Buffer, passphrase: string): Promise<VerifySummary> {
  const { createdAt, dump } = open(file, passphrase)
  for (const table of TABLES) {
    if (table === 'push_subscriptions') continue
    if (!Array.isArray(dump[table])) throw new Error(`Falta la tabla ${table} en el respaldo`)
  }
  const db = await openDb('memory://')
  try {
    await writeTables(db, dump)
    const [row] = await db.query<{ total: number }>('select count(*)::int as total from items')
    const items = Number(row?.total ?? 0)
    const expected = dump.items.length
    if (items !== expected) throw new Error(`Se esperaban ${expected} artículos y se restauraron ${items}`)
    return { items, tables: Object.keys(dump).length, createdAt }
  } finally {
    await db.close()
  }
}
```

Nota: `writeTables` borra e inserta todas las tablas de `TABLES`; como los respaldos antiguos no traen `push_subscriptions`, el bucle de `writeTables` usa `dump[table] ?? []`, así que restaurar un respaldo previo deja esa tabla vacía. Verificar que `openDb('memory://')` aplique migraciones antes de `writeTables` (como en los tests actuales).

**Archivo nuevo:** `server/tools/verifyBackup.ts`

```ts
import { readFileSync } from 'node:fs'
import { verifySealed } from '../db/verify.js'

const file = process.argv[2]
const passphrase = process.env.BACKUP_KEY ?? ''
if (!file || !passphrase) {
  console.error('Uso: npm run db:verificar -- ruta/al/respaldo.wld   (con BACKUP_KEY en el entorno)')
  process.exit(1)
}
try {
  const info = await verifySealed(readFileSync(file), passphrase)
  console.log(`Respaldo verificado: ${info.items} artículos · ${info.tables} tablas · creado ${info.createdAt}`)
} catch (error) {
  console.error(`Respaldo inválido: ${error instanceof Error ? error.message : 'error'}`)
  process.exit(1)
}
```

**Archivo:** `package.json`

- Script `"db:verificar": "tsx server/tools/verifyBackup.ts"`.

**Archivo:** `.github/workflows/backup.yml`

- Después del paso «Crear respaldo cifrado» y **antes** de subir el artefacto:
  ```yaml
  - name: Verificar respaldo
    run: npm run db:verificar -- respaldos/*.wld
    env:
      BACKUP_KEY: ${{ secrets.BACKUP_KEY }}
  ```
- El archivo no se imprime ni se sube si la verificación falla.

**Tests:** ampliar `src/tests/backup.test.ts` o crear `src/tests/backup-verify.test.ts`

- Generar un respaldo con `seal(await readTables(source), KEY)`, llamar `verifySealed(file, KEY)` → devuelve `items` igual al seed y `tables` ≥ 7.
- Clave incorrecta → rechaza con error.
- Archivo con cabecera corrupta → rechaza.
- Respaldo sin `items` (objeto `dump` manipulado no es posible sin cifrar; probar con `open`/`writeTables` o validar que `verifySealed` falla con un archivo `Buffer.from('WLD1...')` truncado y con clave errónea).

## Verificación del plan 05

1. `npm test` y `npm run build`; revisar que `dist/sw.js` exista y contenga los listeners `push` y `notificationclick` (buscar en `dist/sw.js`).
2. `npm run db:respaldar -- respaldos` y `npm run db:verificar -- respaldos/<archivo>.wld` con `BACKUP_KEY` real → mensaje «Respaldo verificado».
3. Manual push (requiere HTTPS o `localhost` y claves VAPID en `.env`): abrir la app en `localhost`, activar avisos en el panel de seguridad, ejecutar `npm run bot` con un ítem que baje de precio o alcance su objetivo, recibir la notificación con la app cerrada y verificar que al pulsarla abre el detalle del ítem. Probar «Desactivar» y confirmar que la suscripción desaparece de `push_subscriptions`.
4. Revisar que `GET /api/push/config` solo devuelva la clave pública, que `/api/push/*` exija sesión y que `VAPID_PRIVATE_KEY` no aparezca en `dist/` ni en logs.
