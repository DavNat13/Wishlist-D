// server/sizes/classify.ts
import type { SizeSystem } from '../types.js'

const RULES: Array<{ system: SizeSystem; words: string[] }> = [
  {
    system: 'top',
    words: ['polera', 'camiseta', 'poleron', 'polerón', 'hoodie', 'chaqueta', 'parka', 'camisa', 'jersey', 'top deportivo'],
  },
  {
    system: 'pants',
    words: ['pantalon', 'pantalón', 'short', 'jogger', 'calza', 'legging', 'buzo', 'jean'],
  },
  {
    system: 'accessory',
    words: ['gorra', 'gorro', 'calcetin', 'calcetín', 'guante', 'cinturon', 'cinturón', 'bufanda', 'mochila'],
  },
  {
    system: 'shoe',
    words: ['zapatilla', 'zapato', 'botin', 'botín', 'calzado', 'sneaker', 'runner', 'footwear', 'sandalia', 'chala', 'running', 'trail'],
  },
]

export function classifySize(input: string): SizeSystem {
  const text = input.toLowerCase()
  for (const rule of RULES) {
    if (rule.words.some((word) => text.includes(word))) return rule.system
  }
  return 'none'
}
