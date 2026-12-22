// server/extractor/slug.ts
const ACRONYMS = new Set([
  'gb', 'tb', 'mb', 'ssd', 'nvme', 'usb', 'hd', 'uhd', '4k', '8k', 'xl', 'xxl',
  'rgb', 'pc', 'tv', 'nfc', 'gps', 'wifi', '5g', '4g', 'lte', 'ram', 'cpu',
])
const IGNORED = /account-verification|verification|captcha|challenge/i

function nameFromPath(raw: string): string {
  try {
    const url = new URL(raw)
    const parts = url.pathname.split('/').filter(Boolean)
    const candidate = parts
      .filter((part) => !/^prod/i.test(part) && !/^\d+$/.test(part) && part.includes('-') && !IGNORED.test(part))
      .sort((a, b) => b.length - a.length)[0]
    if (!candidate) return ''
    return candidate
      .split('-')
      .filter(Boolean)
      .map((word) => (ACRONYMS.has(word.toLowerCase())
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1)))
      .join(' ')
      .slice(0, 120)
  } catch {
    return ''
  }
}

export function nameFromUrl(raw: string): string {
  const direct = nameFromPath(raw)
  if (direct) return direct
  try {
    const go = new URL(raw).searchParams.get('go')
    return go ? nameFromPath(go) : ''
  } catch {
    return ''
  }
}
