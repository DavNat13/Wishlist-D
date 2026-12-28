<div align="center">

<img src="docs/banner.svg" alt="Wishlist-D — Tu lista de deseos que sigue precios y compara tiendas por ti" width="100%" />

<br />

[![Verificación](https://github.com/DavNat13/Wishlist-D/actions/workflows/ci.yml/badge.svg)](https://github.com/DavNat13/Wishlist-D/actions/workflows/ci.yml)
[![Bot de precios](https://github.com/DavNat13/Wishlist-D/actions/workflows/bot.yml/badge.svg)](https://github.com/DavNat13/Wishlist-D/actions/workflows/bot.yml)
[![Respaldo semanal](https://github.com/DavNat13/Wishlist-D/actions/workflows/backup.yml/badge.svg)](https://github.com/DavNat13/Wishlist-D/actions/workflows/backup.yml)

![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalable-5A0FC8?logo=pwa&logoColor=white)
![Licencia](https://img.shields.io/badge/licencia-todos%20los%20derechos%20reservados-B91C1C)

**[Funcionalidades](#-funcionalidades)** ·
**[Cómo funciona](#-cómo-funciona)** ·
**[Arquitectura](#-arquitectura)** ·
**[Seguridad](#-seguridad)** ·
**[Empezar](#-empezar-en-local)** ·
**[Despliegue](#-despliegue)** ·
**[Licencia](#-licencia)**

</div>

---

## ✨ Qué es Wishlist-D

**Wishlist-D** es una lista de deseos personal que trabaja por ti: pegas el link de un producto y la app completa sola el nombre, el precio, la foto y las características; desde ese momento un bot sigue su precio, lo compara con otras tiendas chilenas y te avisa cuando conviene comprar.

> Pensada para una sola persona, protegida con clave y segundo factor, y desplegada 100 % en servicios gratuitos.

<br />

## 🚀 Funcionalidades

<table>
<tr>
<td width="50%" valign="top">

### 🔗 Autorrelleno inteligente
Pega un link y listo: nombre, precio, precio normal, foto, marca y ficha técnica. Lectores específicos para Falabella y Shopify, más un lector genérico basado en JSON-LD, OpenGraph y microdatos. Los links de Mercado Libre, incluido el formato de catálogo `/p/MLC...`, también se aceptan cuando la tienda bloquea la lectura: el nombre sale del slug y las especificaciones y ofertas exactas se completan con SoloTodo, sin eludir bloqueos.

</td>
<td width="50%" valign="top">

### 📈 Seguimiento de precios
Un bot revisa cada artículo cuatro veces al día, guarda el historial y lo dibuja en un gráfico escalonado con mínimo, máximo y detalle al pasar el cursor.

</td>
</tr>
<tr>
<td valign="top">

### 🏪 Comparador de tiendas
Busca el mismo producto en **más de 370 tiendas** mediante la API pública de SoloTodo y, en paralelo, en tiendas directas: Falabella, Paris, Hites, Jumbo, Santa Isabel, Sodimac, Easy, ABC, Construplaza, Asics y tiendas Shopify (Under Armour, Columbia, Doite, Lippi, Rockford, Havaianas, entre otras) y Magento. Las ofertas se unen y deduplican por tienda, dejando la más barata. El comparador se carga y muestra automáticamente dentro de cada tarjeta del home y también en el detalle del producto; distingue tienda oficial de marketplace y muestra el vendedor.

</td>
<td valign="top">

### 🔔 Avisos
Campana en la app y resumen por correo cuando un precio baja, vuelve el stock, aparece una oferta mejor o alguien inicia sesión.

</td>
</tr>
<tr>
<td valign="top">

### 🧠 Coincidencia precisa
Reconoce el mismo producto con nombres distintos usando códigos de modelo, capacidades, variantes (Ultra, Plus, Pro), género y accesorios. Si no está seguro, prefiere no comparar. Además, el comparador de productos pone hasta 4 artículos lado a lado con precio, ahorro, despacho, características y especificaciones técnicas, con filtro de solo diferencias.

</td>
<td valign="top">

### 📱 Diseñada para todo dispositivo
PWA instalable, modo claro y oscuro, diseño adaptado a celular, tablet y escritorio, fotos siempre completas y presupuesto mensual.

</td>
</tr>
</table>

<br />

## 🔍 Cómo funciona

```mermaid
flowchart LR
    A([Pegas un link]) --> B{¿Qué tienda?}
    B -->|Falabella| C[Datos de la página]
    B -->|Shopify| D[API pública de la tienda]
    B -->|Otra| E[JSON-LD · OpenGraph · microdatos]
    C & D & E --> F[Ficha del producto]
    F --> G{¿Tecnología, electro o perfume?}
    G -->|Sí| H[(SoloTodo · 370+ tiendas)]
    G -->|No| I[Falabella · Paris · Hites · Jumbo · Santa Isabel · Sparta · Shopify]
    H & I --> J[Coincidencia por modelo y variante]
    J --> K[Mejor oferta por tienda y vendedor]
    K --> L([Gráfico · comparación · avisos])
```

<br />

## 🏗️ Arquitectura

```mermaid
flowchart TB
    subgraph Usuario
        U[Navegador o PWA]
    end
    subgraph Render
        W[Express 5 + React 19]
    end
    subgraph Neon
        DB[(PostgreSQL 18)]
    end
    subgraph GitHub Actions
        BOT[Bot de precios · cada 6 h]
        BK[Respaldo cifrado · semanal]
        CI[Verificación · cada cambio]
    end
    T[Tiendas y SoloTodo]
    M[Gmail SMTP]

    U -- HTTPS + 2FA --> W
    W --> DB
    BOT --> T
    BOT --> DB
    BOT --> M
    W --> M
    BK --> DB
```

| Capa | Tecnología |
| --- | --- |
| **Interfaz** | React 19, TypeScript estricto, Vite 6, PWA, CSS por componente, `lucide-react` |
| **Servidor** | Node.js 22, Express 5, `tsx` |
| **Base de datos** | PostgreSQL 18 en Neon · PGlite (Postgres embebido) para desarrollo y pruebas |
| **Automatización** | GitHub Actions: bot de precios, respaldos y verificación continua |
| **Correo** | Nodemailer con Gmail SMTP |
| **Pruebas** | Vitest: base de datos, seguridad, comparador, extractor y respaldos |

<br />

## 🔐 Seguridad

| Protección | Detalle |
| --- | --- |
| **Segundo factor** | Código TOTP de 6 dígitos (Google Authenticator), obligatorio en producción y de un solo uso |
| **Clave fuerte** | Mínimo 12 caracteres en producción, comparación en tiempo constante |
| **Bloqueo por intentos** | 5 fallos por IP o 20 en total bloquean 15 minutos; persistente en la base |
| **Sesiones** | Token aleatorio de 256 bits, cookie `HttpOnly` · `Secure` · `SameSite=Strict`, cierre de todas las sesiones |
| **Avisos de acceso** | Cada inicio de sesión y cada bloqueo genera un aviso y un correo |
| **Solo mismo origen** | Toda acción que modifica datos verifica el origen de la petición |
| **Cabeceras** | CSP estricta, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` |
| **SSRF** | El lector de páginas valida la IP real (DNS, IPv6, IP decimal) y cada redirección |
| **Respaldos** | AES-256-GCM con clave derivada por scrypt; inútiles sin `BACKUP_KEY` |

Consulta [`SECURITY.md`](SECURITY.md) para reportar vulnerabilidades.

<br />

## 💻 Empezar en local

**Requisitos:** Node.js 22 o superior.

```bash
git clone https://github.com/DavNat13/Wishlist-D.git
cd Wishlist-D
npm install
cp .env.example .env      # completa tus valores
npm run dev               # API en :3001 · interfaz en :5173
```

Sin `DATABASE_URL`, la app usa PostgreSQL embebido en `data/pglite/`; no hay que instalar nada. En Windows, `start.bat` compila solo si hubo cambios y abre la app.

### Variables de entorno

| Variable | Para qué sirve | Obligatoria |
| --- | --- | :---: |
| `WISHLIST_PIN` | Clave de acceso (12+ caracteres en producción) | ✅ |
| `TOTP_SECRET` | Segundo factor; se genera con `npm run 2fa` | ✅ en producción |
| `DATABASE_URL` | Conexión a PostgreSQL (Neon) | ✅ en producción |
| `APP_URL` | Dirección pública, usada en los correos | Recomendada |
| `SMTP_USER` · `SMTP_PASS` · `NOTIFY_EMAIL` | Correo de avisos (Gmail con contraseña de aplicación) | Opcional |
| `BACKUP_KEY` | Clave para cifrar respaldos (16+ caracteres) | Para respaldos |
| `TRUST_PROXY` | Saltos de proxy de confianza (`1` en Render) | En la nube |
| `BOT_BATCH` · `MARKET_GAP_MS` | Artículos por pasada y pausa entre consultas a una tienda | Opcional |

### Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Desarrollo con recarga automática |
| `npm run build` | Valida reglas, tipos y compila |
| `npm start` | Sirve la app compilada |
| `npm test` | Reglas del proyecto + todas las pruebas |
| `npm run bot` | Revisa precios, compara tiendas y envía avisos |
| `npm run 2fa` | Configura el segundo factor con un QR |
| `npm run correo:prueba` | Envía un correo de prueba |
| `npm run db:copiar` | Copia la base local a `DATABASE_URL` |
| `npm run db:respaldar` | Crea un respaldo cifrado |
| `npm run db:restaurar -- archivo.wld` | Restaura un respaldo (pide confirmación) |
| `npm run imagenes` | Lista y borra fotos que ya no usa ningún artículo |

<br />

## ☁️ Despliegue

Todo funciona con planes gratuitos.

1. **Base de datos · [Neon](https://neon.com)** — proyecto en *AWS US East 1*; su cadena de conexión va en `DATABASE_URL`. Para traer tus datos locales: `npm run db:copiar`.
2. **Página · [Render](https://render.com)** — *New → Blueprint* con este repositorio; `render.yaml` define el servicio. Completa las variables de la tabla anterior.
3. **Bot y respaldos · GitHub Actions** — en *Settings → Secrets and variables → Actions* agrega `DATABASE_URL`, `APP_URL`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL` y `BACKUP_KEY`.

| Tarea | Frecuencia (hora de Chile, verano) |
| --- | --- |
| Bot de precios | 03:17 · 09:17 · 15:17 · 21:17 |
| Respaldo cifrado | Domingos 03:43 · se conservan 90 días |
| Verificación | En cada cambio subido |

> En el plan gratuito de Render la página se suspende tras 15 minutos sin uso y tarda cerca de un minuto en despertar. El bot no depende de ella.

<br />

## 🗂️ Estructura

```text
Wishlist-D/
├── server/
│   ├── auth/         Clave, segundo factor, sesiones y dispositivos
│   ├── db/           Conexión, migraciones, consultas, respaldos y transferencia
│   ├── extractor/    Lector genérico de páginas y protección SSRF
│   ├── market/       Lectores por tienda, comparador, coincidencia y bot
│   ├── notify/       Avisos y correo
│   ├── routes/       API REST
│   ├── tools/        Comandos de línea (bot, 2FA, respaldos…)
│   ├── app.ts        Aplicación Express
│   └── security.ts   Cabeceras y verificación de origen
├── shared/           Tipos y lógica compartida entre servidor e interfaz
├── src/
│   ├── components/   Interfaz por componente, cada uno con su CSS
│   ├── hooks/        Lógica reutilizable de React
│   ├── lib/          Cliente de la API y utilidades
│   └── tests/        Pruebas automatizadas
├── .github/          Flujos de GitHub Actions y Dependabot
└── docs/             Recursos del README
```

<br />

## 🧪 Calidad

- **TypeScript estricto** en servidor e interfaz, sin `any` implícitos.
- **Pruebas automatizadas** de base de datos, seguridad (incluido el vector oficial RFC 6238), comparador con casos reales, extractor, listas de tiendas y respaldos.
- **Reglas del proyecto** verificadas en cada compilación: ningún archivo supera las 150 líneas, la primera línea indica su ruta, sin comentarios y los estilos viven en `.css`.
- **Verificación continua** en GitHub Actions y dependencias revisadas por Dependabot.

<br />

## 🤝 Uso responsable de datos

El comparador usa APIs públicas (SoloTodo, Shopify, Magento, VTEX) y páginas públicas de producto, con pausas entre consultas, timeouts, reintentos moderados y sin eludir protecciones anti-bots. Las tiendas que bloquean el acceso automatizado (Ripley, Lider, Tottus, Corona, Decathlon, Nike, Adidas, entre otras) no se consultan como fuentes directas; Ripley no tiene ofertas activas en SoloTodo desde 2020 y Decathlon no figura en SoloTodo, por lo que quedan fuera; las ofertas de Mercado Libre y de Lider se cubren a través de SoloTodo. Los resultados se guardan en caché por nombre y se informa qué fuentes no respondieron.

<br />

## 📄 Licencia

**Copyright © 2026 DavNat13 — Todos los derechos reservados.**

Este proyecto se publica solo para exhibición. Queda prohibido copiarlo, distribuirlo, modificarlo o usarlo sin autorización escrita del autor. Lee los términos completos en [`LICENSE.md`](LICENSE.md).

<div align="center">
<br />
<sub>Hecho con dedicación en Chile 🇨🇱 por <a href="https://github.com/DavNat13">DavNat13</a></sub>
</div>
