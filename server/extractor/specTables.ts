// server/extractor/specTables.ts
import { canonicalLabel, cleanValue } from './specLabels.js'

const PATTERNS = [
  /<th[^>]*>([\s\S]{1,70}?)<\/th>\s*<td[^>]*>([\s\S]{1,140}?)<\/td>/gi,
  /<dt[^>]*>([\s\S]{1,70}?)<\/dt>\s*<dd[^>]*>([\s\S]{1,140}?)<\/dd>/gi,
  /<li[^>]*>\s*<strong[^>]*>([\s\S]{1,70}?)<\/strong>([\s\S]{1,140}?)<\/li>/gi,
]

export function fromSpecTables(html: string): Record<string, string> {
  const found: Record<string, string> = {}
  const section = html.slice(0, 1500000)
  for (const pattern of PATTERNS) {
    pattern.lastIndex = 0
    let match: RegExpExecArray | null
    let count = 0
    while ((match = pattern.exec(section)) !== null) {
      count += 1
      if (count > 300) break
      const label = canonicalLabel(cleanValue(match[1]))
      const value = cleanValue(match[2])
      if (label && value && !found[label]) found[label] = value
    }
  }
  return found
}
