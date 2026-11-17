// server/extractor/fetchPage.ts
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const BLOCKED = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
]

export function assertPublicUrl(raw: string): URL {
  const url = new URL(raw)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol_not_allowed')
  if (url.port && url.port !== '80' && url.port !== '443') throw new Error('port_not_allowed')
  if (url.hostname.endsWith('.local')) throw new Error('host_not_allowed')
  if (BLOCKED.some((pattern) => pattern.test(url.hostname))) throw new Error('host_not_allowed')
  return url
}

function isChallenge(html: string): boolean {
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.toLowerCase() ?? ''
  return ['cloudflare', 'just a moment', 'access denied', 'attention required', 'captcha'].some((word) => title.includes(word))
}

async function fetchWithBrowser(url: URL): Promise<string> {
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(7000),
    headers: {
      'User-Agent': UA,
      'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  })
  if (!response.ok) throw new Error(`status_${response.status}`)
  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('text/html')) throw new Error('not_html')
  return response.text()
}

async function fetchWithCurl(url: URL): Promise<string> {
  const { stdout } = await run('curl', [
    '-sL',
    '--compressed',
    '--max-time',
    '10',
    '--max-filesize',
    '5000000',
    '-A',
    UA,
    '-H',
    'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    '-H',
    'Accept-Language: es-CL,es;q=0.9,en;q=0.8',
    url.toString(),
  ], {
    encoding: 'utf8',
    maxBuffer: 6 * 1024 * 1024,
    timeout: 14000,
    windowsHide: true,
  })
  return stdout
}

export async function fetchPage(raw: string): Promise<{ html: string; finalUrl: string }> {
  const url = assertPublicUrl(raw)
  let html = ''

  try {
    html = await fetchWithBrowser(url)
  } catch {
    html = ''
  }

  if (!html || isChallenge(html)) {
    try {
      html = await fetchWithCurl(url)
    } catch {
      throw new Error('blocked')
    }
  }

  if (!html || isChallenge(html)) throw new Error('blocked')
  return { html: html.slice(0, 2000000), finalUrl: url.toString() }
}
