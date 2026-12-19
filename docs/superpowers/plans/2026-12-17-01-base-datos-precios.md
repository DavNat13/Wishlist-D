# Plan 01 — Base de datos, campos nuevos y condición del precio

> Ejecutar primero. Deja la base y los contratos que usan los demás planes.
> Diseño: `docs/superpowers/specs/2026-12-17-wishlist-mejoras-design.md`.

## Resultado esperado

- Migración 6 aplicada con columnas para objetivo, compra, condición de precio, advertencia del bot, resumen semanal y suscripciones push, más índices parciales.
- `GET /api/state` entrega por ítem: `targetPrice`, `paidPrice`, `savedAmount`, `priceKind`, `priceLabel`, `checkWarning`, `priceStats` y `bestOffer` con `priceKind`, `priceLabel` y `normalPrice`.
- La tarjeta muestra el precio más barato con insignia **Con tarjeta** o **Precio oferta** cuando la fuente lo declara; el detalle de ofertas hace lo mismo.

## Tarea 1 — Migración 6

**Archivo:** `server/db/migrations.ts`

Agregar como sexto elemento de `STEPS` (el split usa `;\s*\n`):

```sql
alter table items add column target_price integer;
alter table items add column paid_price integer;
alter table items add column saved_amount integer not null default 0;
alter table items add column price_kind text not null default 'unknown';
alter table items add column price_label text not null default '';
alter table items add column target_notified_at timestamptz;
alter table items add column check_warning text not null default '';
alter table offers add column price_kind text not null default 'unknown';
alter table offers add column price_label text not null default '';
alter table settings add column last_weekly_at timestamptz;
create table push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  failures integer not null default 0
);
create index items_tracking_due on items (checked_at asc nulls first) where tracking and not bought;
create index notifications_unread on notifications (created_at desc) where read_at is null;
create index notifications_pending_email on notifications (created_at) where emailed_at is null;
```

**Archivo:** `server/db/transfer.ts`

- `TABLES`: agregar `'push_subscriptions'` al final (para respaldos).
- `SERIALS` no cambia (la tabla nueva no usa serial).

**Verificación:** `npm test` (los tests abren `memory://` y aplican la migración); luego `npm run db:copiar` o arranque local para confirmar migración sobre base existente.

## Tarea 2 — Tipos compartidos y contratos

**Archivo:** `shared/types.ts` (si supera 150 líneas, mover tipos de precio a `shared/priceTypes.ts` y reexportar).

```ts
export type PriceKind = 'card' | 'offer' | 'normal' | 'unknown'

export interface PriceStats {
  min: number
  max: number
  avg: number
  samples: number
  minStore: string
}
```

- `Item`: agregar `targetPrice: number | null`, `paidPrice: number | null`, `savedAmount: number`, `priceKind: PriceKind`, `priceLabel: string`, `checkWarning: string`, `priceStats: PriceStats | null`.
- `BestOffer`: agregar `priceKind: PriceKind`, `priceLabel: string`, `normalPrice: number | null`.
- `OfferView`: agregar `priceKind: PriceKind`, `priceLabel: string`.
- `Notice['kind']`: agregar `'target_hit' | 'date_soon'`.
- `PreviewResult`: agregar opcionales `priceKind?: PriceKind`, `priceLabel?: string`.

**Archivo:** `server/market/types.ts`

- `Offer`: agregar opcionales `priceKind?: PriceKind`, `priceLabel?: string`.
- `ProductData`: agregar opcionales `priceKind?: PriceKind`, `priceLabel?: string`.

**Archivo:** `server/store/seed.ts`

- En el helper `item(...)` agregar valores por defecto: `targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '', checkWarning: '', priceStats: null` y `version: 4`.
- `server/db/state.ts`: `STATE_VERSION = 4`.

**Archivo:** `src/tests/budget.test.ts` (factory `item`): agregar los mismos campos por defecto. Buscar con `grep -rn "boughtAt: null" src server` otros factories y actualizarlos.

## Tarea 3 — Campos de ítem, compra y validación

**Archivo:** `server/routes/itemFields.ts`

```ts
const MAX_PRICE = 999_999_999

function optionalPrice(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_PRICE) return null
  return Math.round(parsed)
}
```

- `ItemInput`: agregar `targetPrice: number | null`, `paidPrice: number | null`, `savedAmount: number`; ampliar el `Omit<Item, ...>` con `'priceKind' | 'priceLabel' | 'priceStats' | 'checkWarning'`.
- `buildItem` devuelve `targetPrice: optionalPrice(input.targetPrice)`, `paidPrice: optionalPrice(input.paidPrice)`, `savedAmount: 0` (ignora siempre `input.savedAmount`).

**Archivo nuevo:** `server/routes/purchase.ts`

```ts
import type { ItemInput } from './itemFields.js'
import type { Item } from '../types.js'

export function applyPurchase(previous: Item | null, next: ItemInput, now = new Date().toISOString()): ItemInput {
  if (!next.bought) return { ...next, boughtAt: null, paidPrice: null, savedAmount: 0 }
  const paid = next.paidPrice ?? previous?.paidPrice ?? next.price
  const boughtAt = previous?.bought ? previous.boughtAt ?? now : now
  const base = previous?.price ?? next.price
  const savedAmount = previous?.bought ? previous.savedAmount : Math.max(0, base - paid)
  return { ...next, paidPrice: paid, boughtAt, savedAmount }
}
```

**Archivo:** `server/db/items.ts`

- `FIELDS`: agregar `['targetPrice', 'target_price']`, `['paidPrice', 'paid_price']`, `['savedAmount', 'saved_amount']`.

**Archivo:** `server/routes/items.ts`

- `POST /items`: tras `buildItem`, `data = applyPurchase(null, data)` antes de insertar; `recordPrice` igual que hoy.
- `PUT /items/:id`: tras `buildItem({ ...item, ...body })` hacer `let patch = applyPurchase(item, patch)`; si `(patch.targetPrice ?? null) !== (item.targetPrice ?? null)` ejecutar `await tx.query('update items set target_notified_at = null where id = $1', [item.id])`.
- No aceptar `savedAmount`, `priceKind` ni `priceLabel` desde el cuerpo.

**Tests nuevos:** `src/tests/purchase.test.ts`

1. Crear pendiente con `paidPrice: 5000` → `paidPrice: null`, `savedAmount: 0`, `boughtAt: null`.
2. Crear comprado con precio 30000 y pagado 27000 → `savedAmount: 3000`, `boughtAt` no nulo.
3. Pasar pendiente (precio 30000) a comprado con `paidPrice: 25000` → `savedAmount: 5000`; un segundo PUT comprado con otro `paidPrice` conserva `savedAmount` y `boughtAt`.
4. Volver a pendiente limpia `paidPrice`, `savedAmount` y `boughtAt`.
5. `buildItem` ignora `savedAmount: 999999` y convierte `targetPrice: '0'`/`-5`/`'abc'` en `null`.

**Archivo:** `server/db/rows.ts`

- `ItemRow`: agregar columnas nuevas y alias `best_price_kind`, `best_price_label`, `best_normal_price`, `min_price`, `max_price`, `avg_price`, `samples`, `min_store`.
- `toItem`: mapear los campos nuevos; `bestOffer` con `priceKind`, `priceLabel`, `normalPrice`; `priceStats` solo si `Number(row.samples) > 0`.

**Archivo:** `server/db/state.ts`

Reemplazar la consulta de `loadState` por:

```sql
select i.*, b.store as best_store, b.price as best_price, b.url as best_url,
       b.normal_price as best_normal_price, b.price_kind as best_price_kind, b.price_label as best_price_label,
       s.min_price, s.max_price, s.avg_price, s.samples, s.min_store
from items i
left join lateral (
  select o.store, o.price, o.url, o.normal_price, o.price_kind, o.price_label from offers o
  where o.item_id = i.id and o.available and split_part(o.url, '/', 3) <> split_part(i.url, '/', 3)
  order by o.price asc limit 1
) b on true
left join lateral (
  select min(h.price)::int as min_price, max(h.price)::int as max_price, round(avg(h.price))::int as avg_price,
         count(*)::int as samples,
         (select h2.store from price_history h2 where h2.item_id = i.id order by h2.price asc, h2.recorded_at desc limit 1) as min_store
  from price_history h where h.item_id = i.id and h.recorded_at > now() - interval '90 days'
) s on true
order by i.created_at desc
```

## Tarea 4 — Detección de condición de precio

**Archivo nuevo:** `server/market/priceKind.ts`

```ts
import type { PriceKind } from '../types.js'

export function kindForDiscount(price: number | null, normalPrice: number | null): PriceKind {
  if (!price) return 'unknown'
  if (normalPrice && normalPrice > price) return 'offer'
  if (normalPrice && normalPrice === price) return 'normal'
  return 'unknown'
}

export function labelForKind(kind: PriceKind, detail = ''): string {
  const clean = detail.normalize('NFD').replace(/[^a-zA-Z0-9 .-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)
  if (kind === 'card') return clean ? `Con tarjeta ${clean}`.slice(0, 40) : 'Con tarjeta'
  if (kind === 'offer') return 'Precio oferta'
  if (kind === 'normal') return 'Precio normal'
  return ''
}
```

**Regla de seguridad:** `detail` solo puede venir de un diccionario fijo (p. ej. `'CMR'`); `labelForKind` igual sanea.

**Archivo:** `server/market/falabella.ts`

- Constante `const CARD_TYPE = /cmr|tarjeta|card|banco|credito|credit/i`.
- `pickPrices(prices: Price[] = [])` (exportarla para tests):
  - Convertir cada entrada con `toPrice(entry.price?.[0])` a `{ type, amount }` y descartar las inválidas.
  - `chosen` = la de menor `amount` (la más barata publicada). `normal` = monto de la entrada con `type === 'normalPrice'` (o `null`).
  - `isCard = CARD_TYPE.test(chosen.type)`; `kind = isCard ? 'card' : (normal && normal > chosen.amount) || !/^normalPrice$/i.test(chosen.type) ? 'offer' : 'normal'`.
  - `detail = /cmr/i.test(chosen.type) ? 'CMR' : ''`; devolver `{ price: chosen.amount, normal: normal && normal > chosen.amount ? normal : null, priceKind: kind, priceLabel: labelForKind(kind, detail) }`.
- `readFalabella` propaga `priceKind` y `priceLabel` en su resultado y `falabella.search` en cada `Offer`.

**Archivo:** `server/market/solotodo.ts`

- En `offersFor`: `normal = toPrice(registry.normal_price)`; `priceKind = kindForDiscount(price, normal)`; agregar `priceKind`, `priceLabel: labelForKind(priceKind)` al `Offer`.
- No se marca `card` desde SoloTodo: su API pública solo expone `offer_price`/`normal_price`.

**Archivo:** `server/market/shopify.ts`

- `searchStore` y `readShopify`: calcular `normal` como hoy y asignar `priceKind = kindForDiscount(price, normal && normal > price ? normal : null)` + `priceLabel = labelForKind(priceKind)`.

**Archivo:** `server/market/magento.ts`

- Igual que Shopify con `regular > price ? regular : null`.

**Archivo:** `server/market/retail.ts` y `server/market/listings.ts`

- Al construir cada `Offer`, asignar `priceKind`/`priceLabel` con `kindForDiscount(listing.price, listing.normalPrice ?? null)`.

**Archivo:** `server/market/reader.ts`

- `Direct` y `ReadResult` incluyen `priceKind: PriceKind`, `priceLabel: string`.
- `direct` propaga desde Falabella/Shopify; si es `null`, `priceKind = kindForDiscount(generic.price, generic.normalPrice ?? null)` y `priceLabel = labelForKind(priceKind)`.
- `linkSoloTodo`, cuando completa `price`/`normalPrice` desde `own`, calcula `priceKind`/`priceLabel` con `kindForDiscount`.
- `readProduct` devuelve ambos campos.

**Tests nuevos:** `src/tests/price-kind.test.ts`

- `kindForDiscount(1000, 1500) === 'offer'`; `(1000, 1000) === 'normal'`; `(1000, null) === 'unknown'`.
- `pickPrices` con `[{ type: 'normalPrice', price: ['20000'] }, { type: 'cmrPrice', price: ['15000'] }]` → `price: 15000`, `priceKind: 'card'`, `priceLabel: 'Con tarjeta CMR'`.
- `pickPrices` con `eventPrice 17990` y `normalPrice 20000` → `priceKind: 'offer'`, `priceLabel: 'Precio oferta'`.
- `pickPrices` solo `normalPrice 20000` → `priceKind: 'normal'`.
- `labelForKind('card', '<script>')` no contiene `<` ni `>`.

## Tarea 5 — Persistencia y API de ofertas

**Archivo:** `server/db/tracking.ts`

- `Reading`: agregar `priceKind: PriceKind`, `priceLabel: string`.
- `saveReading`: `price_kind = $8, price_label = $9` (parámetros nuevos).
- `replaceOffers`: insertar también `price_kind, price_label` con `offer.priceKind ?? 'unknown'` y `(offer.priceLabel ?? '').slice(0, 40)`.
- `OfferRow`: agregar `price_kind`, `price_label`.
- `offersOf`: sin cambio de orden (`order by price asc limit 30`).

**Archivo:** `server/market/tracker.ts`

- `ownReading`: cada retorno incluye `priceKind` y `priceLabel`:
  - propio confiable → los de `read`;
  - si usa la oferta propia (`own`) → `own.priceKind ?? 'unknown'`, `own.priceLabel ?? ''`; si cae a `read` parcial, los de `read`.
  - catch → los de `own` o `'unknown'`/`''`.
- `checkItem`: al llamar `saveReading` pasar los campos nuevos.

**Archivo:** `server/routes/market.ts`

- `GET /items/:id/offers`: agregar `priceKind: row.price_kind`, `priceLabel: row.price_label`.

**Archivo:** `src/lib/api.ts` / tipos cliente: no requiere cambios manuales (reexportan `shared/types`).

**Tests:** ampliar `src/tests/market-db.test.ts`

- Crear oferta `offer('Lider', 799990, 'https://www.lider.cl/ip/1')` con `priceKind: 'card'`, `priceLabel: 'Con tarjeta CMR'`, `normalPrice: 899990`; tras `replaceOffers` y `loadState`, el ítem trae `bestOffer` con `priceKind: 'card'`, `priceLabel: 'Con tarjeta CMR'`, `normalPrice: 899990`.
- Verificar que si hay una oferta más barata no disponible (`available: false`) se ignora y se elige la disponible más barata (comportamiento actual del lateral; test de regresión).

## Tarea 6 — Tarjeta y ofertas con insignia de condición

**Archivo nuevo:** `shared/priceLabels.ts`

```ts
import type { PriceKind } from './types'

export function priceBadge(kind: PriceKind): string {
  return kind === 'card' ? 'Con tarjeta' : kind === 'offer' ? 'Precio oferta' : ''
}
```

**Archivo:** `src/components/ItemCard/CardDeal.tsx`

- Usar `priceBadge(cheaper.priceKind)`; si devuelve texto, renderizar `<span className={`deal__tag deal__tag--${cheaper.priceKind}`}>{cheaper.priceLabel || priceBadge(cheaper.priceKind)}</span>` dentro del enlace `.deal__better`, después del precio.
- El enlace ya muestra el precio más barato (`bestOffer` actualizado por el bot o `compare`); mantener `title` de ahorro y `stopPropagation`.

**Archivo:** `src/components/ItemCard/CardDeal.css`

- Agregar estilos para `.deal__tag`, `.deal__tag--card` y `.deal__tag--offer` con los tokens existentes (`var(--...)`), legibles en tema claro/oscuro, sin brillos ni degradados nuevos. Revisar que el CSS no supere 150 líneas (si pasa, crear `CardDeal.tag.css` e importarlo).

**Archivo:** `src/components/ItemMarket/OfferList.tsx`

- En cada oferta, junto al precio, mostrar la insignia si `priceBadge(offer.priceKind)` no está vacío, usando `offer.priceLabel || priceBadge(...)`, con clase `offer__tag offer__tag--${offer.priceKind}`.
- Agregar estilos en `ItemMarket.css` o `OfferList.css` (respetando el límite de líneas).

**Archivo:** `src/components/ItemDetail/ItemDetail.tsx`

- Junto al precio propio, si `item.priceKind === 'card' || item.priceKind === 'offer'`, mostrar `item.priceLabel || priceBadge(item.priceKind)` como etiqueta `.detail__tag`.

**Archivo:** `src/components/Notifications/NotificationPanel.tsx`

- Agregar iconos para los nuevos `kind`: `target_hit: Target`, `date_soon: CalendarClock` (de `lucide-react`); TypeScript exige el `Record` completo.

## Verificación del plan 01

1. `npm test`: `check-lines: ok`, tests nuevos y existentes verdes (actualizar expectativas de `bestOffer` existentes).
2. `npm run build`.
3. Prueba manual con `npm run dev`:
   - En la lista, un ítem con oferta más barata de otra tienda muestra «Más barato en …: $precio» y la insignia «Con tarjeta» o «Precio oferta» según corresponda.
   - Abrir detalle → ofertas con su insignia; cambiar tema claro/oscuro y ancho móvil.
   - Confirmar en `GET /api/state` que `bestOffer` incluye `priceKind`, `priceLabel`, `normalPrice`.
