// shared/share.ts
export function firstHttpUrl(raw: string): string {
  const match = /https?:\/\/[^\s<>"']+/i.exec(raw)
  if (!match) return ''
  const candidate = match[0].replace(/[),.;!?]+$/g, '')
  if (candidate.length > 600) return ''
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    const text = url.toString()
    return text.length <= 600 ? text : ''
  } catch {
    return ''
  }
}

export function readShare(loc: { pathname: string; search: string }): string {
  const params = new URLSearchParams(loc.search)
  const shared = loc.pathname === '/share' || params.has('url')
  if (!shared) return ''
  for (const key of ['url', 'text', 'title']) {
    const found = firstHttpUrl(params.get(key) ?? '')
    if (found) return found
  }
  return ''
}
