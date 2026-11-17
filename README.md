# Wishlist de David

Lista personal de cosas que quiero comprar. React + TypeScript en el front, Express en el servidor y PostgreSQL como base de datos.

## Arranque rápido

1. `npm install` (solo la primera vez).
2. `npm run dev` para desarrollar, o doble clic en `start.bat` para el uso diario.
3. El servidor imprime la URL local, la de tu red y un QR para el móvil.

PIN por defecto: `1234`. Cámbialo en `.env` (`WISHLIST_PIN`). En producción se exigen al menos 8 caracteres.

## Base de datos

- **En tu PC** (sin `DATABASE_URL`): usa PostgreSQL embebido (PGlite) en `data/pglite/`. No hay que instalar nada.
- **En la nube**: define `DATABASE_URL` con la cadena de conexión de Neon (u otro PostgreSQL).
- La primera vez que arranca con la base vacía, importa automáticamente `data/wishlist.json` (si existe) y sus fotos de `data/uploads/`. Si no hay nada, carga artículos de ejemplo.
- Las tablas se crean y actualizan solas al arrancar (`server/db/migrations.ts`).
- Se guarda el historial de precios de cada artículo. Las fotos y las sesiones también viven en la base de datos.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | API en `:3001` + Vite en `:5173` con hot reload |
| `npm run build` | Valida líneas, tipos y compila a `dist/` |
| `npm start` | Sirve `dist/` y la API en `:3001` |
| `npm test` | Valida líneas y corre los tests |
| `npm run lines` | Solo la guardia de 150 líneas |
| `npm run icons` | Regenera los iconos PNG de la PWA |
| `npm run imagenes` | Lista las fotos subidas que ya no usa ningún artículo (`-- --borrar` para borrarlas) |

## Estructura

- `server/` API, extractor de productos, clasificador de tallas y almacenamiento.
- `src/` interfaz React, estilos por componente y tests.
- `server/db/` conexión, migraciones y consultas a PostgreSQL.
- `data/pglite/` la base de datos local (solo en tu PC).

## Auto-relleno

Pega el link de un producto y pulsa **Auto-rellenar**. El servidor descarga la página y lee JSON-LD, OpenGraph y microdatos. Funciona bien en Decathlon, MercadoLibre y retail chileno. Amazon, Nike y Adidas suelen bloquear bots: en ese caso rellena a mano.

## Reglas del proyecto

- Ningún archivo supera las 150 líneas físicas.
- La línea 1 de cada archivo es su ruta.
- Sin comentarios en el resto del archivo.
- Los estilos viven en archivos `.css`, nunca dentro de `.ts`/`.tsx`.

`npm run lines` hace cumplir las tres primeras reglas.

## PWA

En `localhost` la PWA se instala y funciona offline. Desde el móvil por IP local en HTTP el navegador no registra el service worker: usa un túnel HTTPS (`cloudflared tunnel --url http://localhost:3001`) o instálala como acceso directo.
