// src/lib/sizes.ts
import type { SizeSystem } from '../types'

export const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
export const PANTS_SIZES = Array.from({ length: 13 }, (_, index) => String(28 + index * 2))

export interface ShoeRow {
  eu: number
  usM: string
  usW: string
  uk: string
  cm: number
  cl: number
}

export const SHOE_ROWS: ShoeRow[] = [
  { eu: 36, usM: '4', usW: '5.5', uk: '3.5', cm: 22.5, cl: 36 },
  { eu: 37, usM: '4.5', usW: '6', uk: '4', cm: 23.5, cl: 37 },
  { eu: 38, usM: '5.5', usW: '7', uk: '5', cm: 24, cl: 38 },
  { eu: 39, usM: '6.5', usW: '8', uk: '6', cm: 25, cl: 39 },
  { eu: 40, usM: '7', usW: '8.5', uk: '6.5', cm: 25.5, cl: 40 },
  { eu: 41, usM: '8', usW: '9.5', uk: '7.5', cm: 26, cl: 41 },
  { eu: 42, usM: '9', usW: '10.5', uk: '8', cm: 27, cl: 42 },
  { eu: 43, usM: '10', usW: '11.5', uk: '9', cm: 27.5, cl: 43 },
  { eu: 44, usM: '10.5', usW: '12', uk: '9.5', cm: 28, cl: 44 },
  { eu: 45, usM: '11.5', usW: '13', uk: '10.5', cm: 29, cl: 45 },
  { eu: 46, usM: '12', usW: '13.5', uk: '11', cm: 29.5, cl: 46 },
]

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
