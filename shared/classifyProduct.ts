// shared/classifyProduct.ts
import type { ProductType } from './productTypes'

export type SizeSystem = 'top' | 'pants' | 'shoe' | 'accessory' | 'none'

interface Rule {
  type: ProductType
  weight: number
  words: string[]
}

const RULES: Rule[] = [
  { type: 'phone', weight: 3, words: ['celular', 'smartphone', 'iphone', 'galaxy s', 'galaxy a', 'redmi', 'pixel', 'xiaomi', 'motorola'] },
  { type: 'laptop', weight: 3, words: ['notebook', 'laptop', 'macbook', 'thinkpad', 'ideapad', 'zenbook', 'vivobook', 'pavilion'] },
  { type: 'desktop', weight: 3, words: ['pc de escritorio', 'pc gamer', 'computador', 'desktop', 'torre gamer'] },
  { type: 'tablet', weight: 3, words: ['tablet', 'ipad', 'galaxy tab'] },
  { type: 'tv', weight: 3, words: ['televisor', 'smart tv', 'oled', 'qled', 'pulgadas'] },
  { type: 'audio', weight: 3, words: ['audifono', 'audifonos', 'headphones', 'earbuds', 'airpods', 'parlante', 'speaker', 'soundbar', 'barra de sonido'] },
  { type: 'console', weight: 4, words: ['playstation', 'xbox', 'nintendo', 'consola'] },
  { type: 'camera', weight: 3, words: ['camara', 'mirrorless', 'reflex', 'gopro', 'lente'] },
  { type: 'smartwatch', weight: 4, words: ['smartwatch', 'apple watch', 'galaxy watch', 'garmin', 'reloj inteligente'] },
  { type: 'appliance', weight: 3, words: ['refrigerador', 'lavadora', 'secadora', 'microondas', 'aire acondicionado', 'aspiradora', 'hervidor', 'freidora', 'lavavajillas'] },
  { type: 'clothing', weight: 3, words: ['polera', 'camiseta', 'camisa', 'poleron', 'chaqueta', 'parka', 'pantalon', 'short', 'vestido', 'ropa', 'buzo', 'jean', 'legging', 'calza'] },
  { type: 'shoes', weight: 4, words: ['zapatilla', 'zapatillas', 'zapato', 'botin', 'sandalia', 'sneaker', 'calzado'] },
  { type: 'accessory', weight: 3, words: ['gorra', 'gorro', 'mochila', 'calcetin', 'calcetines', 'guante', 'cinturon', 'bufanda', 'lentes de sol'] },
  { type: 'shoes', weight: 1, words: ['running', 'trail', 'tenis'] },
]

const SPORT = ['running', 'training', 'futbol', 'trekking', 'trail', 'ciclismo', 'gym', 'gimnasio', 'deportivo', 'deportiva', 'natacion', 'yoga', 'crossfit']

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasWord(text: string, word: string): boolean {
  if (word.includes(' ')) return text.includes(word)
  return new RegExp(`\\b${escape(word)}\\b`).test(text)
}

export function classifyProduct(input: string): ProductType {
  const text = normalize(input)
  let best: ProductType = 'other'
  let bestScore = 0
  for (const rule of RULES) {
    const score = rule.words.reduce((sum, word) => (hasWord(text, word) ? sum + rule.weight : sum), 0)
    if (score > bestScore) {
      best = rule.type
      bestScore = score
    }
  }
  return bestScore >= 2 ? best : 'other'
}

export function isSport(input: string): boolean {
  const text = normalize(input)
  return SPORT.some((word) => hasWord(text, word))
}

export function sizeSystemFor(type: ProductType, input: string): SizeSystem {
  if (type === 'shoes') return 'shoe'
  if (type === 'accessory') return 'accessory'
  if (type !== 'clothing') return 'none'
  const text = normalize(input)
  const pants = ['pantalon', 'short', 'jean', 'jogger', 'calza', 'legging', 'buzo']
  return pants.some((word) => hasWord(text, word)) ? 'pants' : 'top'
}
