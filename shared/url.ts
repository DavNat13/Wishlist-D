// shared/url.ts
const TRACKING = /^(utm_.+|fbclid|gclid|mc_cid|mc_eid|igshid)$/i

export function normalizeUrl(raw: string): string {
  const value = raw.trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    url.hash = ''
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '')
    for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key)
    url.searchParams.sort()
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const port = url.port ? `:${url.port}` : ''
    return `${url.protocol}//${url.hostname}${port}${path}${url.search}`
  } catch {
    return ''
  }
}

export function findDuplicateUrl(
  items: Array<{ id: string; name: string; url: string }>,
  url: string,
): { id: string; name: string } | null {
  const needle = normalizeUrl(url)
  if (!needle) return null
  const hit = items.find((item) => normalizeUrl(item.url) === needle)
  return hit ? { id: hit.id, name: hit.name } : null
}
