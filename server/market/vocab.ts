// server/market/vocab.ts
export const STOP = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'y', 'con', 'para', 'en', 'por', 'a', 'un', 'una', 'sp',
  'nuevo', 'nueva', 'original', 'oferta', 'envio', 'gratis', 'color', 'celular', 'smartphone',
  'unisex', 'talla', 'pack', 'x', 'notebook', 'laptop', 'gamer', 'gaming', 'liberado', 'compatible',
  'ram', 'ssd', 'hdd', 'ddr4', 'ddr5', 'amd', 'intel', 'nvidia', 'geforce', 'fhd', 'gen4', 'usb', 'pc',
])

export const GENERIC = new Set([
  'audifonos', 'audifono', 'microfono', 'teclado', 'mouse', 'perfume', 'televisor', 'consola', 'tablet',
  'parlante', 'reloj', 'smartwatch', 'monitor', 'camara', 'refrigerador', 'lavadora', 'polera', 'camiseta',
  'edp', 'edt', 'eau', 'parfum', 'toilette', 'inalambrico', 'inalambricos', 'bluetooth', 'deportivo',
  'deportiva', 'condensador', 'digital', 'superior', 'temporada', 'chaqueta', 'zapatilla', 'zapatillas',
])

export const COLORS = new Set([
  'negro', 'negra', 'blanco', 'blanca', 'gris', 'azul', 'rojo', 'roja', 'verde', 'rosado', 'rosada',
  'amarillo', 'naranjo', 'naranja', 'morado', 'lila', 'celeste', 'beige', 'cafe', 'oscuro', 'claro',
  'black', 'white', 'gray', 'grey', 'blue', 'red', 'green', 'pink', 'silver', 'gold', 'titanium',
  'shadow', 'navy', 'coral', 'fluor', 'multicolor', 'transparente',
])

const COLOR_FORMS: Record<string, string> = {
  negra: 'negro', blanca: 'blanco', roja: 'rojo', rosada: 'rosado',
  black: 'negro', white: 'blanco', gray: 'gris', grey: 'gris', blue: 'azul', red: 'rojo', green: 'verde', pink: 'rosado',
}

export function colorKey(color: string): string {
  return COLOR_FORMS[color] ?? color
}

export const VARIANTS = new Set(['ultra', 'plus', 'pro', 'max', 'mini', 'lite', 'fe', 'slim', 'air', 'neo'])

export const ACCESSORIES = new Set([
  'carcasa', 'funda', 'case', 'protector', 'lamina', 'mica', 'cargador', 'cable', 'cristal',
  'templado', 'soporte', 'adaptador', 'repuesto', 'correa', 'estuche',
])

export const GROUPS: string[][] = [
  ['hombre', 'mujer', 'nino', 'nina', 'ninos', 'infantil', 'kids', 'bebe'],
  ['corta', 'larga'],
  ['heatgear', 'coldgear'],
]

export function isPlainName(word: string): boolean {
  return word.length >= 4 && /^[a-z]+$/.test(word) && !GENERIC.has(word) && !COLORS.has(word) && !GROUPS.some((group) => group.includes(word))
}
