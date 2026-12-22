# Plan: funcionalidades estilo Knasta/SoloTodo en Wishlist-D

Fecha: 2026-12-22. Base: commit `b9c2a60` en `main`.

## Alcance acordado (puntos 1–7)

1. Costo total con despacho (precio + envío cuando exista dato real).
2. Detección de descuentos inflados contra la mediana histórica (90 días).
3. Mínimo histórico explícito y sello "cerca del mínimo".
4. Alternativas más baratas/similares en el detalle.
5. Historial por tienda y "quién bajó" con ofertas previas.
6. Feed de ofertas reales de artículos pendientes (pestaña "Ofertas").
7. Comparador de fichas técnicas entre artículos de la lista.

Queda fuera el punto 8 (cupones/cuotas) por scraping frágil y anti-bots.

## Reglas

- Archivos `.ts/.tsx/.css` ≤ 150 líneas, ruta en línea 1, sin comentarios desde línea 2.
- Estilos solo en `.css`; TypeScript estricto.
- Sin datos inventados: despacho, mediana, mínimo y movimientos salen de la base o del extractor.
- TDD por etapa y verificación final con lint, tests, build y capturas móvil/escritorio.

## Etapas

### A. Lógica compartida y tipos (puntos 2 y 3)

- `shared/types.ts`: `PriceInsight { median, lowest, lowestAt }`; `Item.priceInsight?`, `Item.shipping?`; `shipping?` en `BestOffer`, `OfferSummary`, `PreviewResult`; `previousPrice?`/`minPrice90?` en `OfferView`.
- `shared/priceVerdict.ts`: `medianPrice`, `dealVerdict` (`real`/`inflated`/`unknown`), `DEAL_LABEL`, `lowLabel` (`Mínimo histórico`/`Cerca del mínimo`).
- `src/lib/lowestPrice.ts`: `total`, `shipping`, `ownTotal`, `ownShipping`; compara totales.
- Pruebas: `src/tests/verdict.test.ts`, `src/tests/lowest-price.test.ts`.

### B. Persistencia y extracción (puntos 1 y 5)

- `server/db/migrations.ts`: paso 6 con `items.shipping`, `offers.shipping` y tabla `offer_history`.
- `server/extractor/jsonld.ts` + `types.ts` + `index.ts`: leer `shippingDetails` (JSON-LD) cuando exista.
- `server/db/tracking.ts`: guardar `shipping` en ofertas y lectura propia; `recordOfferHistory`; `offersOf` con `prev_price` y `min_price`.
- `server/market/tracker.ts`: registrar historial de ofertas tras comparar; propagar despacho propio.
- `server/db/state.ts` + `rows.ts`: `priceInsight` (mediana 90d, mínimo histórico y fecha), mejor oferta ordenada por total con despacho.
- `server/routes/market.ts` + `server/routes/itemFields.ts` + `server/db/items.ts`: exponer despacho y movimientos.
- Pruebas: `price-stats.test.ts`, `market-db.test.ts`, `tracker.test.ts`, `extractor.test.ts`.

### C. UI de tarjeta, detalle y mercado (puntos 1, 2, 3, 5)

- `ItemCard`, `CardDeal`, `BuyBadge`, CSS: sellos de descuento real/inflado, mínimo/cerca del mínimo, total con despacho.
- `PriceStatsPanel`, `ItemMarket`, `OfferList`, `ProductSearchRow`: mediana, mínimo histórico, despacho/total y movimientos por tienda (`StoreMoves.tsx`).
- `ItemModal` (`draft.ts`, `DetailsFields.tsx`, `useItemDraft.ts`): campo Despacho.
- Pruebas: `price-stats-panel.test.ts`, `price-badges-ui.test.ts`, nuevas pruebas de `StoreMoves`/`OfferList`.

### D. Alternativas, feed y comparador (puntos 4, 6, 7)

- `src/lib/alternatives.ts` + `ItemDetail/Alternatives.tsx`: búsqueda por nombre, ofertas más baratas/similares, total con despacho.
- `src/lib/deals.ts` + `selectors.ts` + `Tabs` + `EmptyState` + `WishlistView`: pestaña "Ofertas" con pendientes que cumplen criterios reales.
- `ItemDetail/SpecCompare.tsx`: selector de otro artículo y tabla lado a lado con diferencias destacadas.
- `App.tsx` pasa `items` al detalle.
- Pruebas: `alternatives.test.ts`, `deals.test.ts`, `selectors.test.ts`, `spec-compare.test.ts`.

### E. Verificación y cierre

- `npm run lint`, `npm test`, `npm run build`.
- Preview temporal con `DATABASE_URL=memory://` y capturas Playwright móvil/escritorio.
- Actualizar `PRODUCT.md`, limpiar temporales, commit y push a `origin/main`.
