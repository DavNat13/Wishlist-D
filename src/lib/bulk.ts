// src/lib/bulk.ts
import { normalizeUrl } from '../../shared/url'

export interface BulkResult {
  line: number
  url: string
  status: 'pending' | 'added' | 'duplicate' | 'error'
  name?: string
  message?: string
}

export interface ParsedLinks {
  urls: string[]
  invalid: number
  overLimit: number
  lines: BulkResult[]
}

export function parseUrlList(text: string, limit = 20): ParsedLinks {
  const parsed: ParsedLinks = { urls: [], invalid: 0, overLimit: 0, lines: [] }
  const seen = new Set<string>()
  const maximum = Number.isFinite(limit) ? Math.max(0, Math.min(20, Math.floor(limit))) : 20
  text.split(/\r?\n/).forEach((raw, index) => {
    const url = raw.trim()
    if (!url) return
    const key = normalizeUrl(url)
    const row: BulkResult = { line: index + 1, url, status: 'pending' }
    if (!key || url.length > 600 || /\s/.test(url)) {
      parsed.invalid++
      row.status = 'error'
      row.message = 'Link inválido: usa una URL http o https de hasta 600 caracteres'
    } else if (seen.has(key)) {
      row.status = 'duplicate'
      row.message = 'Link repetido en este lote'
    } else {
      seen.add(key)
      if (parsed.urls.length >= maximum) {
        parsed.overLimit++
        row.status = 'error'
        row.message = `No procesado: máximo ${maximum} links por lote`
      } else parsed.urls.push(url)
    }
    parsed.lines.push(row)
  })
  return parsed
}
