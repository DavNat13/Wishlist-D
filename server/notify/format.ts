// server/notify/format.ts
const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })

export function money(value: number): string {
  return clp.format(value)
}
