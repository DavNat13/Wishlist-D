// server/extractor/heuristics.ts
import { storeAlias } from './link.js'

export function parsePrice(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, '')
  if (!cleaned) return null
  const lastDot = cleaned.lastIndexOf('.')
  const lastComma = cleaned.lastIndexOf(',')
  let normalized = cleaned
  if (lastDot >= 0 && lastComma >= 0) {
    normalized = lastDot > lastComma
      ? cleaned.replace(/,/g, '')
      : cleaned.replace(/\./g, '').replace(',', '.')
  } else if (lastComma >= 0) {
    const decimals = cleaned.length - lastComma - 1
    const single = cleaned.split(',').length === 2
    normalized = decimals <= 2 && single ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '')
  } else if (lastDot >= 0) {
    const decimals = cleaned.length - lastDot - 1
    const dots = cleaned.split('.').length - 1
    normalized = decimals <= 2 && dots === 1 ? cleaned : cleaned.replace(/\./g, '')
  }
  const value = Number(normalized)
  if (!Number.isFinite(value) || value <= 0) return null
  return Math.round(value)
}

export function cleanTitle(html: string): string {
  const raw = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, 140)
}

export function storeFromUrl(url: string): string {
  const alias = storeAlias(url)
  if (alias) return alias
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    const label = host.split('.')[0] ?? host
    return label.charAt(0).toUpperCase() + label.slice(1)
  } catch {
    return ''
  }
}

export function shortTitle(title: string, store: string): string {
  if (!store) return title
  const parts = title.split(/\s*[|·–-]\s*/).filter(Boolean)
  const kept = parts.filter((part) => !part.toLowerCase().includes(store.toLowerCase()))
  return (kept.length ? kept : parts).join(' ').slice(0, 120).trim()
}
