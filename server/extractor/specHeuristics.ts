// server/extractor/specHeuristics.ts
import type { ProductType } from '../../shared/productTypes.js'

const STORAGE_TYPES: ProductType[] = ['phone', 'laptop', 'desktop', 'tablet', 'console']
const RAM_TYPES: ProductType[] = ['phone', 'laptop', 'desktop', 'tablet']
const SCREEN_TYPES: ProductType[] = ['phone', 'laptop', 'tablet', 'tv']
const BATTERY_TYPES: ProductType[] = ['phone', 'laptop', 'tablet', 'smartwatch', 'audio']
const CPU_TYPES: ProductType[] = ['phone', 'laptop', 'desktop', 'tablet']

export function fromTitle(text: string, type: ProductType): Record<string, string> {
  const found: Record<string, string> = {}
  const raw = text.slice(0, 400)

  if (STORAGE_TYPES.includes(type)) {
    const storage = /(\d{2,4})\s?(GB|TB)\b/i.exec(raw)
    if (storage) {
      const amount = Number(storage[1])
      const unit = storage[2].toUpperCase()
      if (unit === 'TB' || amount >= 64) found.Almacenamiento = `${amount} ${unit}`
    }
  }

  if (RAM_TYPES.includes(type)) {
    const ram = /(?:ram\s*(\d{1,3})\s?gb)|(?:(\d{1,3})\s?gb\s*ram)/i.exec(raw)
    const amount = ram?.[1] ?? ram?.[2]
    if (amount) found.RAM = `${amount} GB`
  }

  if (SCREEN_TYPES.includes(type)) {
    const screen = /(\d{1,2}(?:[.,]\d)?)\s*(?:"|pulgadas|inches|in\b)/i.exec(raw)
    if (screen) {
      const value = screen[1].replace(',', '.')
      const label = type === 'tv' ? 'Pulgadas' : 'Pantalla'
      found[label] = type === 'tv' ? `${value} pulgadas` : `${value} pulgadas`
    }
  }

  if (BATTERY_TYPES.includes(type)) {
    const battery = /(\d{3,5})\s?mah\b/i.exec(raw)
    if (battery) found['Batería'] = `${battery[1]} mAh`
  }

  if (CPU_TYPES.includes(type)) {
    const cpu = /(intel core i[3579]|ryzen [3579]|apple m[1-4]|snapdragon [a-z0-9 ]{1,18}|dimensity \d{2,4})/i.exec(raw)
    if (cpu) found.Procesador = cpu[1].replace(/\s+/g, ' ').trim()
  }

  if (type === 'phone' || type === 'tablet' || type === 'smartwatch') {
    if (/\b5g\b/i.test(raw)) found.Conectividad = '5G'
  }

  if (type === 'tv') {
    const resolution = /\b(8K|4K|UHD|QHD|FULL HD|FHD)\b/i.exec(raw)
    if (resolution) found.Resolución = resolution[1].toUpperCase()
    const panel = /\b(OLED|QLED|NEO QLED|LED|IPS|VA)\b/i.exec(raw)
    if (panel) found.Panel = panel[1].toUpperCase()
    const hz = /(\d{2,3})\s?hz\b/i.exec(raw)
    if (hz) found.Frecuencia = `${hz[1]} Hz`
  }

  if (type === 'camera') {
    const mp = /(\d{2,3})\s?mp\b/i.exec(raw)
    if (mp) found.Resolución = `${mp[1]} MP`
  }

  if (type === 'appliance') {
    const capacity = /(\d+(?:[.,]\d+)?)\s?(litros|kg|pies cubicos)\b/i.exec(raw)
    if (capacity) found.Capacidad = `${capacity[1]} ${capacity[2]}`
  }

  return found
}
