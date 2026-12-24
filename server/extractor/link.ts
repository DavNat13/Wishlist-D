// server/extractor/link.ts
const EMBEDDED = ['go', 'url', 'u', 'target', 'redirect']
const WRAPPER = /account-verification|verification|captcha|challenge|blocked|login|redirect/i
const STORES: Record<string, string> = {
  meli: 'Mercadolibre', mercadolibre: 'Mercadolibre', lider: 'Lider',
  falabella: 'Falabella', sodimac: 'Sodimac', paris: 'Paris', easy: 'Easy',
  tottus: 'Tottus', hites: 'Hites', abc: 'Abc', ripley: 'Ripley',
}

function parse(raw: string): URL | null {
  try {
    const url = new URL(raw.trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function embedded(raw: string): string {
  const url = parse(raw)
  if (!url) return ''
  const wrapper = WRAPPER.test(url.pathname)
  for (const key of EMBEDDED) {
    const value = url.searchParams.get(key) ?? ''
    if (!/^https?:\/\//i.test(value)) continue
    if (key === 'go' || wrapper || /mercadolibre|meli\.la/i.test(url.hostname)) return value
  }
  return ''
}

export function unwrapLink(raw: string): string {
  let current = raw.trim()
  const seen = new Set<string>()
  while (current && !seen.has(current)) {
    seen.add(current)
    const next = embedded(current)
    if (!next) break
    current = next.trim()
  }
  return current
}

export function storeAlias(raw: string): string {
  const url = parse(raw)
  if (!url) return ''
  const host = url.hostname.replace(/^(www\d?|simple)\./, '')
  const label = host.split('.')[0]?.toLowerCase() ?? ''
  return STORES[label] ?? ''
}

export function linkCandidates(raw: string, extra: string[] = []): string[] {
  const list: string[] = []
  const add = (value: string) => {
    const clean = (value ?? '').trim()
    if (clean && !list.includes(clean)) list.push(clean)
    const unwrapped = unwrapLink(clean)
    if (unwrapped && !list.includes(unwrapped)) list.push(unwrapped)
  }
  add(raw)
  for (const item of extra) add(item)
  return list
}

export function resolveLink(raw: string): { input: string; url: string; store: string; short: boolean } {
  const input = raw.trim()
  const url = unwrapLink(input)
  const parsed = parse(url)
  const host = parsed?.hostname.replace(/^(www\d?|simple)\./, '') ?? ''
  return {
    input,
    url,
    store: storeAlias(input) || storeAlias(url),
    short: host === 'meli.la',
  }
}
