# Wishlist de David

Lista personal de cosas que quiero comprar. React + TypeScript en el front, Express en el servidor y un JSON local como base de datos.

## Arranque rápido

1. `npm install` (solo la primera vez).
2. `npm run dev` para desarrollar, o doble clic en `start.bat` para el uso diario.
3. El servidor imprime la URL local, la de tu red y un QR para el móvil.

PIN por defecto: `1234`. Cámbialo en `.env` (`WISHLIST_PIN`), idealmente por uno de 6 dígitos o más. Las sesiones se guardan en `data/sessions.json` y **Cerrar sesión** las invalida.

Cada hora se guarda un respaldo automático en `data/backups/` (se conservan los últimos 48). Si `wishlist.json` se daña, el servidor lo restaura solo desde el respaldo más reciente.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | API en `:3001` + Vite en `:5173` con hot reload |
| `npm run build` | Valida líneas, tipos y compila a `dist/` |
| `npm start` | Sirve `dist/` y la API en `:3001` |
| `npm test` | Valida líneas y corre los tests |
| `npm run lines` | Solo la guardia de 150 líneas |
| `npm run icons` | Regenera los iconos PNG de la PWA |
| `npm run imagenes` | Lista las imágenes subidas que ya no usa ningún artículo (`-- --borrar` para borrarlas) |

## Estructura

- `server/` API, extractor de productos, clasificador de tallas y almacenamiento.
- `src/` interfaz React, estilos por componente y tests.
- `data/wishlist.json` tu lista (se crea con ejemplos la primera vez).
- `data/uploads/` imágenes que arrastras al formulario.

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
