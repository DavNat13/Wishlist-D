// server/market/http.ts
import { resolvePublic } from '../extractor/guard.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const GAP_MS = Number(process.env.MARKET_GAP_MS ?? 1500)
const last = new Map<string, number>()
const FATAL = /^(host_not_allowed|protocol_not_allowed|port_not_allowed|invalid_url|dns_failed)/

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function isRetryableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return !FATAL.test(message)
}

export function retryDelay(attempt: number, base = Number(process.env.MARKET_RETRY_MS ?? 1000)): number {
  return Math.max(0, base) * 2 ** attempt
}

async function throttle(host: string): Promise<void> {
  const previous = last.get(host) ?? 0
  const next = Math.max(Date.now(), previous + GAP_MS)
  last.set(host, next)
  await wait(next - Date.now())
}

export class HttpError extends Error {
  constructor(public status: number, url: string) {
    super(`http_${status} ${new URL(url).hostname}`)
  }
}

async function follow(url: string, accept: string, timeoutMs: number, headers: Record<string, string> = {}): Promise<Response> {
  let current = url
  for (let hop = 0; hop < 5; hop += 1) {
    const target = await resolvePublic(current)
    await throttle(target.host)
    const response = await fetch(target.url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': UA, Accept: accept, 'Accept-Language': 'es-CL,es;q=0.9', ...headers },
    })
    const location = response.headers.get('location')
    if (response.status < 300 || response.status >= 400 || !location) return response
    current = new URL(location, target.url).toString()
  }
  throw new Error('too_many_redirects')
}

async function request(url: string, accept: string, timeoutMs = 15000, headers: Record<string, string> = {}): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response
    let body: string
    try {
      response = await follow(url, accept, timeoutMs, headers)
      body = await response.text()
    } catch (error) {
      if (!isRetryableError(error) || attempt === 2) throw error
      await wait(retryDelay(attempt))
      continue
    }
    const limited = response.status === 429 || response.status === 503 || body.startsWith('local_rate_limited')
    if (limited) {
      if (attempt < 2) {
        await wait(Math.max(4000 * (attempt + 1), retryDelay(attempt)))
        continue
      }
      throw new HttpError(429, url)
    }
    if (response.status >= 500) {
      if (attempt < 2) {
        await wait(retryDelay(attempt))
        continue
      }
      throw new HttpError(response.status, url)
    }
    if (!response.ok) throw new HttpError(response.status, url)
    return body
  }
  throw new HttpError(429, url)
}

export async function getJson<T>(url: string, timeoutMs = 15000, headers: Record<string, string> = {}): Promise<T> {
  return JSON.parse(await request(url, 'application/json', timeoutMs, headers)) as T
}

export function getHtml(url: string, timeoutMs = 15000): Promise<string> {
  return request(url, 'text/html,application/xhtml+xml', timeoutMs)
}

export function nextData<T>(html: string): T | null {
  const match = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)
  if (!match) return null
  try {
    return JSON.parse(match[1]) as T
  } catch {
    return null
  }
}

export function toPrice(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : null
  if (typeof value !== 'string') return null
  const digits = value.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  const parsed = Number(digits)
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null
}
