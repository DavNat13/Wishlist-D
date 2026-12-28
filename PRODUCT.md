# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 + Vite + TypeScript estricto en `src/`; Express 5 + PostgreSQL/Neon (o PGlite en memoria) en `server/`; PWA instalable. Convenciones propias del repo: máximo 150 líneas por archivo `.ts/.tsx/.css`, ruta en la primera línea, sin comentarios desde la línea 2, estilos solo en `.css` (ver `scripts/check-lines.mjs`).

## Users

Una sola persona (su dueño) que mantiene una lista de deseos de productos comprables en Chile y la revisa desde el celular o el escritorio para decidir cuándo y dónde comprar. Protegida con clave y segundo factor (TOTP), uso personal.

## Product Purpose

Guardar artículos que se quieren comprar con su precio, tienda, categoría y ficha; seguir su precio automáticamente, compararlo con otras tiendas chilenas y avisar cuando baja o cuando conviene comprar. El éxito es ver de un vistazo qué falta comprar, cuál es el precio más bajo disponible y cuánto se ahorra frente a la propia tienda o el presupuesto mensual.

## Positioning

Comparador de precios chileno integrado a una lista de deseos personal: el bot revisa cuatro veces al día, conserva historial y ofertas por tienda (SoloTodo para tecnología y electro; en paralelo y fusionadas por tienda: Falabella, Paris, Hites, Jumbo, Santa Isabel, Sodimac, Easy, ABC, Construplaza, Asics, Sparta, Shopify y Magento), y la tarjeta muestra directamente la mejor oferta encontrada. No hace scraping a Knasta ni elude bloqueos; Ripley, Lider, Tottus, Corona y Decathlon no se consultan como fuentes directas.

## Operating Context

- Moneda CLP; los precios suelen terminar en miles (por ejemplo $39.990).
- La lista se usa a diario para revisar pendientes, presupuesto del mes, favoritos y fechas objetivo; los comprados pasan a una pestaña aparte con su gasto y ahorro.
- También se agregan productos buscando por nombre sin tener el link, o pegando links en lote.
- La app funciona como PWA instalable; el modo offline es de solo lectura con la última lista guardada.
- La base en la nube (Neon) tiene artículos reales; los scripts de mantenimiento y el bot corren contra ella.

## Capabilities and Constraints

- Tarjeta y detalle deben mostrar el precio más bajo encontrado entre tiendas (`lowestPrice`), la tienda del mejor precio, el despacho cuando existe dato real y el ahorro frente a la tienda propia.
- "Pendientes" lista solo artículos no comprados; "Comprados" solo los comprados; "Ofertas" reúne pendientes con oferta más barata, descuento real frente a la mediana histórica o mínimo histórico.
- Detección de descuentos inflados contra la mediana de 90 días, mínimo histórico explícito y sello "cerca del mínimo".
- Comparador de precios entre tiendas, "mismo producto más barato" e historial de "quién bajó" (coincidencia exacta por marca, modelo y atributos), visible y cargado automáticamente solo dentro del detalle del producto, que además conserva el historial de precios del artículo. Las tarjetas del home no muestran el comparador.
- Links de Mercado Libre, incluidos los de catálogo (`/p/MLC...`), se aceptan aunque la página bloquee la lectura: nombre desde el slug, especificaciones y ofertas exactas desde SoloTodo, y comparador de tiendas automático en el detalle. Sin eludir antibots.
- Comparador de productos lado a lado (hasta 4) desde las tarjetas del home: resumen, precio y compra, ahorro, despacho, objetivo, condición del precio y características/especificaciones técnicas, con filtro de solo diferencias.
- El despacho solo se muestra si viene del extractor (JSON-LD) o del campo manual; si falta no se inventa.
- Búsqueda por nombre con puntaje de coincidencia (`searchScore`), filtro por tienda y orden por relevancia o precio total con despacho.
- No inventar ofertas, testimonios, cifras ni logos; trabajos de diseño solo con datos reales o estados de ejemplo explícitos.
- Cambios mínimos y enfocados; sin refactors fuera de alcance.

## Brand Commitments

- Nombre: Wishlist-D.
- Idioma de la interfaz: español de Chile, tono directo y cercano.
- Conserva el diseño original de tarjetas y controles redondeados, con las fuentes del sistema y el azul institucional de la Universidad de Chile (`#0033A0`) como color de acento en lugar del celeste original.

## Evidence on Hand

- Datos reales de la nube: ~38 artículos, ofertas en 6+ tiendas, historial de precios.
- Datos locales de ejemplo en `data/wishlist.json` para desarrollo.
- Capturas de verificación en `.playwright-mcp/`.

## Product Principles

- El precio más bajo encontrado es el protagonista de cada tarjeta.
- Menos pasos para decidir: pendientes claros, comparación visible y acción de compra directa.
- La utilidad manda sobre la decoración; la identidad vive en tipografía, color y detalles de etiqueta de precio.
- Todo dato mostrado debe venir de la base o del resultado real de la búsqueda.
