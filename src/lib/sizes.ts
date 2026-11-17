// src/lib/sizes.ts
import { SHOE_ROWS } from '../../shared/sizes'
import type { SizeSystem } from '../types'

export { SHOE_ROWS } from '../../shared/sizes'
export type { ShoeRow } from '../../shared/sizes'

export const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
export const PANTS_SIZES = Array.from({ length: 13 }, (_, index) => String(28 + index * 2))

export const SYSTEM_LABEL: Record<SizeSystem, string> = {
  top: 'Talla de ropa',
  pants: 'Talla de pantalón',
  shoe: 'Talla de zapatilla',
  accessory: 'Talla única',
  none: 'Sin talla',
}

export function sizeOptions(system: SizeSystem): string[] {
  if (system === 'top') return TOP_SIZES
  if (system === 'pants') return PANTS_SIZES
  if (system === 'shoe') return SHOE_ROWS.map((row) => String(row.eu))
  return []
}

export function shoeDetail(eu: string): string {
  const row = SHOE_ROWS.find((entry) => String(entry.eu) === eu)
  if (!row) return ''
  return `US M ${row.usM} · US W ${row.usW} · UK ${row.uk} · ${row.cm} cm · CL ${row.cl}`
}
