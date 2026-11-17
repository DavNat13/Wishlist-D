# Wishlist de David

Lista personal de cosas que quiero comprar. React + TypeScript en el front, Express en el servidor y PostgreSQL como base de datos.

## Arranque rápido

1. `npm install` (solo la primera vez).
2. `npm run dev` para desarrollar, o doble clic en `start.bat` para el uso diario.
3. El servidor imprime la URL local, la de tu red y un QR para el móvil.

## Seguridad

- **Clave** en `.env` (`WISHLIST_PIN`): en producción, mínimo 12 caracteres (mejor una frase).
- **Segundo factor**: `npm run 2fa` genera el código QR para Google Authenticator y la variable `TOTP_SECRET`. En producción es obligatorio. Cada código sirve una sola vez.
- **Intentos**: 5 fallos por IP o 20 en total bloquean el acceso 15 minutos (se guarda en la base, sobrevive a reinicios).
- **Avisos**: cada inicio de sesión y cada bloqueo crea un aviso en la campana y un correo.
- **Sesiones**: el escudo de la cabecera muestra los dispositivos conectados y permite cerrar todas las sesiones.
- Solo se aceptan acciones desde la propia página (cookie `SameSite=Strict` y verificación de origen), con cabeceras de seguridad (CSP, HSTS, anti-iframe).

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
| `npm run 2fa` | Genera el segundo factor (QR para Google Authenticator) |
| `npm run db:copiar` | Copia la base local a la de `DATABASE_URL` (Neon) |
| `npm run imagenes` | Lista las fotos subidas que ya no usa ningún artículo (`-- --borrar` para borrarlas) |

## Estructura

- `server/` API, extractor de productos, clasificador de tallas y almacenamiento.
- `src/` interfaz React, estilos por componente y tests.
- `server/db/` conexión, migraciones y consultas a PostgreSQL.
- `data/pglite/` la base de datos local (solo en tu PC).

## Bot de precios y comparador

- **Autorrelleno**: al pegar el link de un producto se leen solos el nombre, el precio, la foto y las características.
- **Seguimiento**: `npm run bot` revisa cada artículo pendiente, guarda el historial de precios y crea avisos cuando baja el precio, vuelve el stock o aparece más barato en otra tienda.
- **Comparador**: tecnología, electro y perfumes usan la API pública de [SoloTodo](https://publicapi.solotodo.com/) (más de 300 tiendas chilenas). Ropa y outdoor se buscan en Falabella y en tiendas Shopify (Under Armour, Doite, Lippi, Patagonia, Merrell, Salomon, etc.).
- **Avisos**: campana en la app y un correo resumen (si configuras SMTP).
- El bot es respetuoso: espera entre consultas a una misma tienda y reintenta cuando una tienda pide esperar.

## Publicar en la nube (gratis)

1. **Base de datos – [Neon](https://neon.com)**: crea un proyecto y copia la *connection string* (`postgresql://…?sslmode=require`).
2. **Pasar tus datos**: en tu PC, con `DATABASE_URL` apuntando a Neon en `.env`, ejecuta `npm start` una vez; importará `data/wishlist.json` automáticamente.
3. **Página – [Render](https://render.com)**: *New → Blueprint* con este repositorio (usa `render.yaml`). Completa `DATABASE_URL`, `WISHLIST_PIN` (mínimo 12 caracteres), `TOTP_SECRET` (de `npm run 2fa`) y `APP_URL` (la URL que te da Render).
4. **Bot – GitHub Actions**: en *Settings → Secrets and variables → Actions* agrega `DATABASE_URL`, `APP_URL` y, para correo, `SMTP_USER`, `SMTP_PASS` y `NOTIFY_EMAIL`. El flujo `.github/workflows/bot.yml` corre cada 6 horas; también puedes lanzarlo a mano desde la pestaña *Actions*.
5. **Correo con Gmail**: activa la verificación en dos pasos y crea una *contraseña de aplicación*; esa va en `SMTP_PASS`.

En el plan gratis de Render la página se duerme tras 15 minutos sin uso y tarda cerca de un minuto en despertar. El bot no depende de eso.

## Auto-relleno (lector genérico)

Pega el link de un producto y pulsa **Auto-rellenar**. El servidor descarga la página y lee JSON-LD, OpenGraph y microdatos. Funciona bien en Decathlon, MercadoLibre y retail chileno. Amazon, Nike y Adidas suelen bloquear bots: en ese caso rellena a mano.

## Reglas del proyecto

- Ningún archivo supera las 150 líneas físicas.
- La línea 1 de cada archivo es su ruta.
- Sin comentarios en el resto del archivo.
- Los estilos viven en archivos `.css`, nunca dentro de `.ts`/`.tsx`.

`npm run lines` hace cumplir las tres primeras reglas.

## PWA

En `localhost` la PWA se instala y funciona offline. Desde el móvil por IP local en HTTP el navegador no registra el service worker: usa un túnel HTTPS (`cloudflared tunnel --url http://localhost:3001`) o instálala como acceso directo.
