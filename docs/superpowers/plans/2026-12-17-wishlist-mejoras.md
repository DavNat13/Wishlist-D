# Plan maestro — Mejoras Wishlist-D (2026-12-17)

Diseño de referencia: `docs/superpowers/specs/2026-12-17-wishlist-mejoras-design.md`.

## Orden de ejecución

| Plan | Contenido | Depende de |
| --- | --- | --- |
| `2026-12-17-01-base-datos-precios.md` | Migración 6, tipos, validación, condición de precio (tarjeta/oferta) y tarjeta con precio más barato etiquetado | — |
| `2026-12-17-02-compra-inteligente.md` | Precio objetivo, veredicto, estadísticas, ahorro real, seguimiento inteligente | Plan 01 |
| `2026-12-17-03-avisos-bot.md` | Recordatorios de fecha, resumen semanal, bot resistente | Plan 01 |
| `2026-12-17-04-captura.md` | Share Target, duplicados, categoría sugerida, comparar al guardar, alta masiva, offline de lectura | Plan 01 |
| `2026-12-17-05-push-respaldos.md` | Web Push (service worker propio), verificación de respaldos en CI | Plan 01 |

Los planes 02–05 tocan zonas distintas; pueden ejecutarse en ramas/worktrees separadas después de integrar el Plan 01. Todos parten de `main` en `b112280`.

## Reglas para quien implementa

- Leer `AGENTS.md` y respetar `scripts/check-lines.mjs`: máximo 150 líneas por archivo `.ts/.tsx/.css/.js/.html`, primera línea `// ruta/archivo.ext`, sin comentarios desde la línea 2, estilos en CSS.
- TDD por tarea: escribir el test que falla, implementación mínima, test verde, revisar líneas.
- No confiar en campos calculados por el servidor (`savedAmount`, `priceKind` del ítem, `bestOffer`) desde el cuerpo HTTP.
- No introducir HTML sin escapar en correos ni etiquetas provenientes de páginas externas.
- Al terminar cada plan: `npm test`, `npm run build` y prueba manual en navegador (móvil 375 px y escritorio). Si algo no se pudo verificar, decirlo.

## Verificación global al cerrar todos los planes

1. `npm test` → `check-lines: ok` y todos los tests verdes (59 actuales + nuevos).
2. `npm run build` → `tsc --noEmit` y `vite build` sin errores.
3. Base existente (copia local de `data/pglite` o Neon de staging) migra a versión 6 y `GET /api/state` responde con los campos nuevos.
4. Prueba manual: crear con link compartido, duplicado, precio objetivo, comprado con precio pagado, tarjeta con oferta etiquetada, campana y correo de prueba.
5. Revisar que no se filtren `VAPID_PRIVATE_KEY`, `BACKUP_KEY` ni `DATABASE_URL` en respuestas, logs ni bundle del cliente.
