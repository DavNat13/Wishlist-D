# Wishlist-D — Diseño de mejoras 2026-12-17

## Intención

Hacer que Wishlist-D ayude a decidir **cuándo comprar**, capture productos **más rápido** desde el celular y trabaje **sola** con avisos confiables, sin sumar servicios pagos ni debilitar la seguridad de una app personal de un solo usuario.

## Restricciones del proyecto

- Cada archivo de código tiene máximo 150 líneas, la primera línea es `// ruta/archivo.ext` (o `/* ruta.css */`), sin comentarios desde la línea 2 y estilos en `.css` (`scripts/check-lines.mjs`).
- TypeScript estricto, React 19, Express 5, PostgreSQL/PGlite, `vite-plugin-pwa`, Vitest.
- Datos y avisos pueden contener nombres/precios de compras personales: nada de secretos hacia el cliente ni HTML sin escapar en correos.
- Los endpoints nuevos van detrás de `requireAuth` y `sameOriginOnly` (ya montados en `server/app.ts`); las URLs externas pasan por `safeUrl` y `resolvePublic` (anti-SSRF).
- No se agregan servicios externos de pago. Web Push usa claves VAPID propias y el mismo servidor.

## Decisiones de diseño

### 1. Condición del precio (tarjeta / oferta / normal)

- Se agrega `PriceKind = 'card' | 'offer' | 'normal' | 'unknown'` y `priceLabel` (máximo 40 caracteres) a ofertas, historial visible y al ítem.
- **Solo se muestra «Con tarjeta» cuando la fuente lo declara explícitamente** (p. ej. tipos de precio de Falabella como `cmrPrice`/tarjeta/banco). Nunca se deduce por ser más barato.
- «Precio oferta» se asigna cuando hay precio normal mayor al precio ofrecido (`normalPrice > price`) o un tipo de evento/internet/oferta; precio regular sin evidencia queda `normal`/`unknown` y sin insignia.
- En la tarjeta, `bestOffer` (la oferta disponible más barata de otra tienda, ya calculada en `loadState`) incluye `priceKind` y `priceLabel`, y `CardDeal` muestra la insignia junto al precio más barato. `OfferList` hace lo mismo por oferta.
- Las etiquetas se generan desde un diccionario fijo del servidor, no desde texto libre de la página.

### 2. Precio objetivo

- `items.target_price` (entero nullable, `0`/vacío = sin objetivo).
- Aviso `target_hit` una sola vez por episodio «precio efectivo ≤ objetivo», con `target_notified_at` como marca; se limpia cuando el precio efectivo sube sobre el objetivo o cuando cambia el objetivo.
- Precio efectivo = mínimo entre precio propio y la mejor oferta disponible de otra tienda.

### 3. Veredicto de compra y estadísticas

- Función pura compartida `verdictFrom(stats, current, targetPrice)` y `rangeStats(points, days, now)` en `shared/priceVerdict.ts`.
- `/api/state` incluye por ítem `priceStats`: mínimo, máximo, promedio y muestras de 90 días, más tienda del mínimo. La tarjeta calcula el veredicto sin pedir historial; `ItemMarket` usa el historial completo para rangos 30/90/365.
- Reglas: con menos de 4 muestras → `unknown` (sin insignia). Con objetivo alcanzado → `good`. Si no: `good` si el precio actual está a ≤2 % del mínimo o ≥10 % bajo el promedio; `wait` si está ≥5 % sobre el promedio; si no, `fair`.
- Insignias: **Buen precio** (`good`), **Precio habitual** (`fair`), **Mejor esperar** (`wait`).

### 4. Ahorro real

- `items.paid_price` (precio pagado) y `saved_amount` (instantánea calculada por el servidor al marcar comprado).
- Al marcar comprado se abre diálogo con precio pagado (por defecto el precio actual). Ahorro = `max(0, precio_actual_al_comprar - precio_pagado)`, multiplicado por cantidad al sumar; en el diálogo también se muestra la diferencia contra el objetivo si existe. `savedAmount` **no** se acepta desde el cuerpo HTTP.
- `totals` agrega `savedThisMonth`; `BudgetBar` lo muestra si es mayor que 0. Al volver a pendiente se limpian `paid_price`, `saved_amount` y `bought_at`.

### 5. Seguimiento inteligente

- `trackedItems` revisa siempre todos los favoritos y completa el lote `BOT_BATCH` con los no favoritos más antiguos por `checked_at` (nulos primero). Se añade índice parcial.

### 6. Captura

- **Share Target** en el manifest (`action: '/share'`, `method: 'GET'`, params `title/text/url`). La app extrae el primer `http(s)` del texto, abre el modal con autorrelleno y limpia la URL con `history.replaceState`. Con `GET` no hay CSRF.
- **Duplicados**: `shared/url.ts` normaliza URLs (esquema/host en minúscula, sin fragmento, sin parámetros de seguimiento `utm_*`, `fbclid`, `gclid`, sin barra final). `POST /api/items` responde `409 { error: 'duplicate', itemId, name }` salvo `allowDuplicate: true`; el cliente ofrece abrir el existente.
- **Categoría sugerida**: al aplicar el preview, si `productType` es `other`, se clasifica con nombre + URL antes de sugerir categoría; se respeta la elección manual.
- **Comparar al guardar**: tras crear, el cliente llama en segundo plano a `POST /api/items/:id/compare` (mismo `runTracker(db, id)` con bloqueo por ítem) y actualiza el estado al terminar.
- **Alta masiva**: modal con hasta 20 links (uno por línea); preview + creación secuenciales, sin duplicados, con resumen y errores por línea.
- **Offline de solo lectura**: el estado exitoso se guarda en `localStorage` (`wl-state-cache`) con fecha; si falla la red se muestra la última copia por ≤7 días con aviso «Sin conexión · solo lectura». Un 401 borra la caché. No hay cola de escrituras.

### 7. Avisos y automatización

- Recordatorios `date_soon`: aviso único cuando faltan ≤7 días (con fecha objetivo en el título y dedupe 30 días) y aviso «Hoy vence…» el día objetivo. Zona horaria `America/Santiago`.
- Resumen semanal por correo (`server/notify/weekly.ts`): lunes (zona Chile) y con `settings.last_weekly_at` de más de 6 días; incluye pendientes, gasto y ahorro del mes, mejores ofertas (≥3 % bajo el precio actual), objetivos alcanzados, errores/advertencias de revisión y fechas próximas. HTML escapado.
- Bot más resistente: reintentos con retroceso para errores de red/timeout/429/5xx en `http.ts`; `compare()` informa fuentes fallidas. Si hay precio pero fallaron algunas tiendas se guarda `check_warning` (aviso suave); si no se obtuvo precio por ninguna vía se marca `check_error` y cuenta como fallo.

### 8. Web Push y respaldos

- PWA pasa a `injectManifest` con `src/sw.ts`: precache, fallback de navegación, evento `push` y `notificationclick` (solo abre URLs del mismo origen). `vite-plugin-pwa` sigue generando manifest y registro.
- Claves VAPID: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` en entorno (Render y secreto de GitHub Actions para el bot). La privada nunca sale del servidor. `/api/push/config` devuelve solo la pública.
- Tabla `push_subscriptions` (endpoint único, claves, fallos). Suscripción/baja autenticadas, con validación de longitud y `https` (o `http://localhost` en desarrollo). `sendPush` se dispara tras insertar un aviso (sin bloquear), elimina suscripciones 404/410 y deja el correo como respaldo.
- Respaldo: `npm run db:verificar -- <archivo.wld>` abre el archivo con `BACKUP_KEY`, valida tablas y lo restaura en una base PGlite en memoria; el workflow de respaldo lo ejecuta justo después de crear el archivo.

## Fuera de alcance

- Multiusuario, compartir listas, cuentas externas, pagos o scraping autenticado.
- Cola offline de escrituras y sincronización en conflicto.
- Push en iOS sin PWA instalada (requisito de la plataforma).

## Criterios de aceptación globales

- `npm test` (check-lines + Vitest) y `npm run build` pasan.
- Cada plan deja migración aplicada en base limpia y en base existente, con tests nuevos.
- Revisión visual en navegador móvil (375 px) y escritorio en tema claro y oscuro; sin cambios genéricos de diseño.
