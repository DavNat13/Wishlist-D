# Plan 02 — Compra inteligente

> Requiere Plan 01 integrado. Diseño: `docs/superpowers/specs/2026-12-17-wishlist-mejoras-design.md`.
> Al terminar: precio objetivo con aviso, veredicto de compra, estadísticas por rango, ahorro real y seguimiento con prioridad a favoritos.

## Tarea 1 — Precio objetivo en el ítem

**Archivos:** `src/components/ItemModal/draft.ts`, `DetailsFields.tsx`, `useItemDraft.ts`

- `Draft`: agregar `targetPrice: number`.
- `emptyDraft`: `targetPrice: 0`; `draftFrom`: `targetPrice: item.targetPrice ?? 0`.
- `draftPayload`: `targetPrice: draft.targetPrice > 0 ? Math.round(draft.targetPrice) : null`.
- `DetailsFields`: después de «Precio (CLP)», agregar campo «Precio objetivo (CLP)»:
  ```tsx
  <label className="field">
    <span className="field__label">Precio objetivo (CLP)</span>
    <input className="input mono" type="number" min="0" step="10" value={draft.targetPrice}
      onChange={(event) => set('targetPrice', Number(event.target.value))} placeholder="Sin objetivo" />
  </label>
  ```
- `useItemDraft.apply`: no tocar `targetPrice` al autorrellenar (es decisión del usuario).

**Archivos:** `src/components/ItemCard/CardDeal.tsx`, `src/components/ItemDetail/ItemDetail.tsx`

- En la tarjeta, si `item.targetPrice && !item.bought`: mostrar chip `Objetivo {money(item.targetPrice)}` con clase `deal__target` y `is-hit` si `item.price <= item.targetPrice`.
- En el detalle, mostrar en `.detail__meta` un `<span>` con `Target` (lucide) y `Objetivo {money(item.targetPrice)}`; si `item.price <= item.targetPrice`, texto «En tu objetivo».
- Estilos en los CSS existentes (o archivo nuevo si se supera 150 líneas).

## Tarea 2 — Aviso `target_hit` en el bot

**Archivo:** `server/db/tracking.ts`

- `TrackedRow`: agregar `target_price: number | null`, `target_notified_at: Date | string | null`.
- Nueva función:
  ```ts
  export async function markTargetNotified(db: Db, id: string, when: Date | null): Promise<void> {
    await db.query('update items set target_notified_at = $2 where id = $1', [id, when])
  }
  ```

**Archivo nuevo:** `server/notify/target.ts` (lógica pura + guardado)

```ts
import type { Db } from '../db/client.js'
import { markTargetNotified } from '../db/tracking.js'
import { money } from './format.js'
import { addNotice } from './notices.js'

export interface TargetOffer { store: string; price: number; url: string }

export async function checkTarget(db: Db, item: {
  id: string; name: string; url: string; price: number; target_price: number | null
  target_notified_at: Date | string | null
}, ownPrice: number | null, best: TargetOffer | null): Promise<boolean> {
  const target = Number(item.target_price ?? 0)
  if (!target) return false
  const candidates = [ownPrice ?? item.price, best?.price].filter((v): v is number => typeof v === 'number' && v > 0)
  if (!candidates.length) return false
  const effective = Math.min(...candidates)
  if (effective > target) {
    if (item.target_notified_at) await markTargetNotified(db, item.id, null)
    return false
  }
  if (item.target_notified_at) return false
  const viaOffer = Boolean(best && best.price === effective && best.price < (ownPrice ?? item.price))
  const added = await addNotice(db, {
    itemId: item.id,
    kind: 'target_hit',
    title: `${item.name.slice(0, 70)} alcanzó tu precio objetivo de ${money(target)}`,
    body: viaOffer
      ? `${best?.store} lo tiene a ${money(effective)}.`
      : `Precio actual ${money(effective)}.`,
    url: viaOffer ? best?.url ?? item.url : item.url,
  }, 1)
  await markTargetNotified(db, item.id, new Date())
  return added
}
```

**Archivo:** `server/market/tracker.ts`

- En `checkItem`, después de `replaceOffers`:
  ```ts
  const bestOther = offers.filter((o) => o.available && hostOf(o.url) !== hostOf(item.url)).sort((a, b) => a.price - b.price)[0]
  const targetBest = bestOther ? { store: bestOther.store, price: bestOther.price, url: bestOther.url } : null
  if (await checkTarget(db, item, price, targetBest)) summary.notices += 1
  ```
- Importar `checkTarget`; el `best` existente para `better_offer` se mantiene.

**Tests nuevos:** `src/tests/target.test.ts` (con `openDb('memory://')` e `importState(db, createSeed())`)

1. Precio propio 25000, objetivo 25000, sin marca previa → crea aviso `target_hit`, marca `target_notified_at`; una segunda llamada no duplica.
2. Precio efectivo sube sobre el objetivo → limpia `target_notified_at`; una nueva bajada vuelve a avisar.
3. Oferta de otra tienda a 22000 con precio propio 30000 y objetivo 23000 → aviso con URL de la oferta y texto con la tienda.
4. Sin objetivo (`target_price: null`) → no crea aviso.

## Tarea 3 — Veredicto de compra y estadísticas

**Archivo nuevo:** `shared/priceVerdict.ts`

```ts
import type { PricePoint, PriceStats } from './types'

export type Verdict = 'good' | 'fair' | 'wait' | 'unknown'
export const VERDICT_LABEL: Record<Verdict, string> = {
  good: 'Buen precio', fair: 'Precio habitual', wait: 'Mejor esperar', unknown: '',
}

export function pointsInRange(points: PricePoint[], days: number, now = Date.now()): PricePoint[] {
  const from = now - days * 86_400_000
  return points.filter((point) => new Date(point.recordedAt).getTime() >= from)
}

export function statsOf(points: PricePoint[]): PriceStats | null {
  let min = Infinity, max = -Infinity, total = 0, minStore = ''
  for (const point of points) {
    if (point.price < min) { min = point.price; minStore = point.store }
    if (point.price > max) max = point.price
    total += point.price
  }
  const samples = points.length
  if (!samples) return null
  return { min, max, avg: Math.round(total / samples), samples, minStore }
}

export function verdictFrom(stats: PriceStats | null, current: number, targetPrice = 0): Verdict {
  if (targetPrice > 0 && current > 0 && current <= targetPrice) return 'good'
  if (!stats || stats.samples < 4 || !stats.min || !stats.avg || !current) return 'unknown'
  if (current <= stats.min * 1.02 || current <= stats.avg * 0.9) return 'good'
  if (current >= stats.avg * 1.05) return 'wait'
  return 'fair'
}
```

**Archivo nuevo:** `src/components/ItemCard/BuyBadge.tsx` (+ `BuyBadge.css`)

```tsx
import { VERDICT_LABEL, type Verdict } from '../../../shared/priceVerdict'

export function BuyBadge({ verdict }: { verdict: Verdict }) {
  if (verdict === 'unknown') return null
  return <span className={`buy-badge buy-badge--${verdict}`}>{VERDICT_LABEL[verdict]}</span>
}
```

Estilos sobrios con tokens existentes (verde suave para `good`, neutro para `fair`, ámbar para `wait`), accesibles en claro/oscuro, sin animaciones decorativas.

**Integración en tarjeta:** `src/components/ItemCard/ItemCard.tsx`
- Importar `verdictFrom` y `BuyBadge`; calcular `const verdict = verdictFrom(item.priceStats, item.price, item.targetPrice ?? 0)` y renderizar `<BuyBadge verdict={verdict} />` en `.card__foot` (sin desplazar precio/fecha).

**Integración en detalle:** nuevos archivos
- `src/components/ItemMarket/PriceStatsPanel.tsx`: props `{ points: PricePoint[]; current: number; targetPrice: number }`; selector de rango 30/90/365 (estado en `ItemMarket`), muestra `statsOf(points)` (mínimo, máximo, promedio, muestras, tienda más barata) y `<BuyBadge verdict={verdictFrom(stats, current, targetPrice)} />`. Si no hay muestras: «Sin historial en este rango».
- `src/components/ItemMarket/ItemMarket.tsx`: estado `range` (90 por defecto); `const points = pointsInRange(history, range)`; pasar `points` a `PriceChart` y `PriceStatsPanel`; mantener `history` completo para el selector.
- `src/components/ItemMarket/PriceStatsPanel.css` (o reutilizar `ItemMarket.css` si cabe).

**Tests nuevos:** `src/tests/verdict.test.ts`

- `statsOf([])` → `null`; con 5 puntos calcula min/max/avg/tienda del mínimo.
- `pointsInRange` filtra por fecha usando `now` fijo.
- `verdictFrom`: menos de 4 muestras → `unknown`; objetivo alcanzado con `current <= target` → `good` aunque no haya historial; actual a 2 % del mínimo → `good`; actual 10 % bajo promedio → `good`; actual 6 % sobre promedio → `wait`; actual en promedio → `fair`.
- `src/tests/store.test.ts` o `market-db.test.ts`: insertar 4 precios históricos (usar `recordPrice` con precios distintos) y verificar que `loadState` devuelve `priceStats` con `samples`, `avg` y `minStore` coherentes.

## Tarea 4 — Ahorro real al marcar comprado

**Archivo nuevo:** `src/components/BoughtDialog/BoughtDialog.tsx` (+ `BoughtDialog.css`)

- Props: `{ item: Item; onCancel: () => void; onConfirm: (paidPrice: number) => Promise<void> }`.
- Estado `paid` (string, inicial `String(item.price)`), `busy`, `error`; `useScrollLock()`.
- Cálculo visible:
  - `saved = item.price - paidNumber`; texto `Ahorras {money(saved)}` si `saved >= 0`, o `Pagas {money(-saved)} más que el precio actual`.
  - Si `item.targetPrice`: `vsObjetivo = item.targetPrice - paidNumber`; texto `Frente a tu objetivo: ahorras {money(vsObjetivo)}` o `te pasas por {money(-vsObjetivo)}`.
- Validación: entero `0 <= paid <= 999_999_999`; si no, error «Ingresa un precio válido» y no llamar `onConfirm`.
- Formulario accesible (`role="dialog"`, `aria-modal`, label «Precio pagado (CLP)», botones Cancelar / Confirmar compra). Al confirmar: `setBusy(true); try { await onConfirm(Math.round(paidNumber)) } finally { setBusy(false) }`.

**Archivo:** `src/hooks/useItemActions.ts`
- Agregar `async function buy(item: Item, paidPrice: number) { await attempt(() => update(item.id, { bought: true, paidPrice }), 'Marcado como comprado', 'No se pudo actualizar') }`.
- `toggleBought` se mantiene para volver a pendiente.

**Archivo:** `src/App.tsx`
- Estado `const [buying, setBuying] = useState<Item | null>(null)`.
- Handler `askBought(item)`: si `item.bought` → `actions.toggleBought(item)`; si no → `setBuying(item)`.
- Pasar `onToggleBought={askBought}` a `WishlistView` e `ItemDetail`.
- Renderizar `BoughtDialog` si `buying`; `onConfirm={async (paid) => { await actions.buy(buying, paid); setBuying(null) }}`; si el `attempt` falla no cerrar (hacer que `buy` devuelva el booleano de `attempt` y cerrar solo si es `true`).

**Archivo:** `src/lib/selectors.ts`
- `totals`: agregar `savedThisMonth` = suma de `item.savedAmount * item.quantity` de comprados con `boughtAt` en el mes actual.
- Test en `src/tests/budget.test.ts`: comprado este mes con `savedAmount: 5000, quantity: 2` suma 10000; comprado de otro mes no suma; pendiente no suma.

**Archivos:** `src/components/BudgetBar/BudgetBar.tsx`, `WishlistView.tsx`
- Prop nueva `savedThisMonth: number`; `WishlistView` pasa `sums.savedThisMonth`.
- Mostrar debajo de la barra, solo si `savedThisMonth > 0`: `Ahorraste {money(savedThisMonth)} este mes`.

**Archivo:** `server/routes/export.ts`
- Agregar columnas `precio_objetivo`, `precio_pagado`, `ahorro` a `HEADERS` y filas (`item.targetPrice ?? ''`, `item.paidPrice ?? ''`, `item.savedAmount`). Mantener escape CSV actual.

## Tarea 5 — Seguimiento inteligente

**Archivo:** `server/db/tracking.ts` — reemplazar `trackedItems`:

```ts
export async function trackedItems(db: Db, onlyId?: string): Promise<TrackedRow[]> {
  if (onlyId) return db.query<TrackedRow>('select * from items where id = $1', [onlyId])
  const limit = Math.max(1, Number(process.env.BOT_BATCH ?? 60))
  const favorites = await db.query<TrackedRow>(
    'select * from items where tracking and not bought and favorite order by checked_at asc nulls first',
  )
  const rest = limit - favorites.length
  if (rest <= 0) return favorites
  const others = await db.query<TrackedRow>(
    `select * from items where tracking and not bought and not favorite
     order by checked_at asc nulls first limit $1`,
    [rest],
  )
  return [...favorites, ...others]
}
```

**Test nuevo:** `src/tests/tracking.test.ts` (PGlite en memoria)
- Insertar 3 favoritos y 3 no favoritos con distintos `checked_at` (uno `null`); con `BOT_BATCH=2` deben venir los 3 favoritos (aunque superen el lote) y ningún no favorito.
- Con `BOT_BATCH=4`: 3 favoritos + el no favorito con `checked_at` más antiguo (o `null` primero).
- Restaurar `process.env.BOT_BATCH` en `afterEach`.

## Verificación del plan 02

1. `npm test` y `npm run build`.
2. Manual: crear artículo con precio objetivo; en detalle ver objetivo y veredicto; rango 30/90/365 cambia gráfico y estadísticas; marcar comprado abre diálogo, calcular ahorro y verlo en `BudgetBar`; volver a pendiente limpia precio pagado; exportar CSV incluye columnas nuevas.
3. Simular aviso de objetivo (precio actual ≤ objetivo en un ítem con `target_notified_at` nulo) con `refresh` y ver campana.
