// src/lib/format.ts
const clp = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function money(value: number): string {
  return clp.format(value)
}

export function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function dateLabel(value: string | null): string {
  if (!value) return ''
  const date = parseDate(value)
  if (!date) return ''
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short' }).format(date)
}

export function daysUntil(value: string | null): number | null {
  if (!value) return null
  const target = parseDate(value)
  if (!target) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}
