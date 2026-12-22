// shared/categories.ts
import { classifyProduct } from './classifyProduct'
import type { ProductType } from './productTypes'
import { isSport, normalize } from './text'

const CANDIDATES: Record<ProductType, string[]> = {
  phone: ['Tecnología', 'Informática'],
  laptop: ['Tecnología', 'Informática'],
  desktop: ['Tecnología', 'Informática'],
  tablet: ['Tecnología', 'Informática'],
  tv: ['Tecnología', 'Hogar'],
  audio: ['Tecnología', 'Hogar'],
  console: ['Tecnología'],
  camera: ['Tecnología'],
  smartwatch: ['Tecnología'],
  appliance: ['Hogar', 'Tecnología'],
  clothing: ['Ropa', 'Vestuario', 'Moda'],
  shoes: ['Calzado', 'Zapatillas'],
  accessory: ['Accesorios'],
  other: ['Otros'],
}

export const normalizeName = normalize

const NAME_RULES: Array<{ category: string; words: string[] }> = [
  { category: 'Perfumes', words: ['perfume', 'perfumes', 'colonia', 'colonias', 'eau de parfum', 'eau de toilette', 'edp', 'edt', 'desodorante', 'maquillaje', 'labial', 'shampoo', 'acondicionador', 'serum', 'cosmetica', 'cosmetico'] },
  { category: 'Libros', words: ['libro', 'libros', 'novela', 'comic', 'manga', 'enciclopedia', 'cuaderno'] },
  { category: 'Juguetes', words: ['juguete', 'juguetes', 'lego', 'muneca', 'muneco', 'peluche', 'rompecabezas', 'didactico', 'didacticos'] },
  { category: 'Muebles', words: ['mueble', 'muebles', 'silla', 'mesa', 'escritorio', 'estante', 'closet', 'cama', 'sofa', 'comoda', 'velador', 'repisa'] },
  { category: 'Herramientas', words: ['taladro', 'martillo', 'destornillador', 'herramienta', 'herramientas', 'sierra', 'atornillador', 'llave ajustable', 'nivel laser'] },
  { category: 'Bebé', words: ['bebe', 'biberon', 'cuna', 'panal', 'panales', 'mamadera', 'coche de bebe', 'silla de auto'] },
  { category: 'Mascotas', words: ['mascota', 'mascotas', 'perro', 'gato', 'alimento para perro', 'alimento para gato', 'arena para gato', 'juguete para perro'] },
  { category: 'Supermercado', words: ['supermercado', 'abarrote', 'abarrotes', 'leche', 'arroz', 'aceite', 'cafe molido', 'galleta', 'detergente', 'papel higienico', 'azucar', 'harina', 'fideos'] },
  { category: 'Joyería', words: ['joya', 'joyas', 'anillo', 'collar', 'pulsera', 'aros', 'cadena de oro'] },
  { category: 'Deporte', words: ['pelota', 'bicicleta', 'mancuerna', 'mancuernas', 'pesa', 'pesas', 'esterilla', 'balon', 'raqueta', 'guantes de boxeo'] },
]

const COLORS = ['#0033A0', '#34D399', '#F59E0B', '#A78BFA', '#FB923C', '#F472B6', '#94A3B8', '#3DD6D0', '#E11D48', '#65A30D']

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchesName(name: string, word: string): boolean {
  const text = normalize(name)
  return word.includes(' ') ? text.includes(word) : new RegExp(`\\b${escape(word)}\\b`).test(text)
}

export function categoryColor(name: string): string {
  const key = normalizeName(name)
  const sum = [...key].reduce((total, char) => total + char.charCodeAt(0), 0)
  return COLORS[sum % COLORS.length]
}

export function categoryCandidates(type: ProductType, name: string): string[] {
  const named = NAME_RULES.filter((rule) => rule.words.some((word) => matchesName(name, word))).map((rule) => rule.category)
  const sport = isSport(name) && (type === 'clothing' || type === 'shoes' || type === 'accessory') ? ['Deporte'] : []
  if (named.length) return [...new Set([...named, ...sport])]
  const base = CANDIDATES[type] ?? ['Otros']
  return [...new Set([...sport, ...base])]
}

export function suggestedCategory(type: ProductType, name: string): string {
  return categoryCandidates(type, name)[0] ?? 'Otros'
}

export function findCategory(
  categories: Array<{ id: string; name: string }>,
  candidates: string[],
): string | null {
  const normalized = categories.map((category) => ({ ...category, key: normalizeName(category.name) }))
  for (const candidate of candidates) {
    const key = normalizeName(candidate)
    const exact = normalized.find((category) => category.key === key)
    if (exact) return exact.id
  }
  for (const candidate of candidates) {
    const key = normalizeName(candidate)
    if (key.length < 3) continue
    const partial = normalized.find((category) => category.key.includes(key) || key.includes(category.key))
    if (partial) return partial.id
  }
  return null
}

export function inferredType(type: ProductType, name: string, url = ''): ProductType {
  if (type !== 'other') return type
  return classifyProduct(`${name} ${url}`)
}

export function suggestedCategoryId(
  categories: Array<{ id: string; name: string }>,
  type: ProductType,
  name: string,
  url = '',
): string | null {
  const finalType = inferredType(type, name, url)
  return findCategory(categories, categoryCandidates(finalType, name))
}
