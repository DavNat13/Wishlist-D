// server/extractor/fetchPage.ts
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolvePublic } from './guard.js'
import type { Target } from './guard.js'

const run = promisify(execFile)
const MAX_HOPS = 5
const MARK = '\n__WL_META__'
const BLOCKED_URL = /account-verification|suspicious-traffic|\/captcha|\/challenge|\/blocked(?:\?|$)/i
const BLOCKED_HTML = /suspicious-traffic|account-verification|cf-challenge|captcha-delivery|px-captcha|perimeterx|_pxappid/i
const BLOCKED_TITLES = ['cloudflare', 'just a moment', 'access denied', 'attention required', 'captcha', 'account verification', 'robot or human', 'human verification', 'access to this page has been denied']

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const ACCEPT = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
const LANGUAGE = 'es-CL,es;q=0.9,en;q=0.8'

interface Hop {
  status: number
  location: string
  html: string
}

export class BlockedPageError extends Error {
  finalUrl: string
  urls: string[]

  constructor(finalUrl: string, urls: string[] = []) {
    super('blocked')
    this.finalUrl = finalUrl
    this.urls = [...new Set([...urls, finalUrl].filter(Boolean))]
  }
}

export function isChallenge(html: string, url = ''): boolean {
  if (BLOCKED_URL.test(url) || BLOCKED_HTML.test(html.slice(0, 50000))) return true
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.toLowerCase() ?? ''
  return BLOCKED_TITLES.some((word) => title.includes(word))
}

async function hopWithFetch(target: Target): Promise<Hop> {
  const response = await fetch(target.url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(7000),
    headers: { 'User-Agent': UA, 'Accept-Language': LANGUAGE, Accept: ACCEPT },
  })
  const location = response.headers.get('location') ?? ''
  if (response.status >= 300 && response.status < 400) return { status: response.status, location, html: '' }
  if (!response.ok) throw new Error(`status_${response.status}`)
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) throw new Error('not_html')
  return { status: response.status, location: '', html: await response.text() }
}

async function hopWithCurl(target: Target): Promise<Hop> {
  const pinned = target.address.includes(':') ? `[${target.address}]` : target.address
  const { stdout } = await run('curl', [
    '-s', '--compressed', '--max-time', '10', '--max-filesize', '5000000', '--proto', '=http,https',
    '--resolve', `${target.host}:${target.port}:${pinned}`,
    '-A', UA, '-H', `Accept: ${ACCEPT}`, '-H', `Accept-Language: ${LANGUAGE}`,
    '-w', `${MARK}%{http_code} %{redirect_url}`,
    target.url.toString(),
  ], { encoding: 'utf8', maxBuffer: 6 * 1024 * 1024, timeout: 14000, windowsHide: true })
  const cut = stdout.lastIndexOf(MARK)
  const [code = '0', location = ''] = stdout.slice(cut + MARK.length).trim().split(' ')
  return { status: Number(code), location, html: cut >= 0 ? stdout.slice(0, cut) : stdout }
}

interface Page { html: string; finalUrl: string }

function isSecurity(error: unknown): boolean {
  return error instanceof Error && error.message.endsWith('_not_allowed')
}

async function follow(raw: string, hop: (target: Target) => Promise<Hop>, visited: string[]): Promise<Page> {
  let current = raw
  for (let step = 0; step <= MAX_HOPS; step += 1) {
    const target = await resolvePublic(current)
    visited.push(target.url.toString())
    const result = await hop(target)
    if (result.status >= 300 && result.status < 400 && result.location) {
      current = new URL(result.location, target.url).toString()
      continue
    }
    if (result.status >= 400) throw new Error(`status_${result.status}`)
    return { html: result.html, finalUrl: target.url.toString() }
  }
  throw new Error('too_many_redirects')
}

function blocked(visited: string[], fallback: string): BlockedPageError {
  return new BlockedPageError(visited[visited.length - 1] || fallback, visited)
}

export async function fetchPage(raw: string): Promise<{ html: string; finalUrl: string }> {
  await resolvePublic(raw)
  const visited = [raw]
  let page: Page | null = null
  try {
    page = await follow(raw, hopWithFetch, visited)
  } catch (error) {
    if (isSecurity(error)) throw error
  }
  if (!page || !page.html || isChallenge(page.html, page.finalUrl)) {
    const curlVisited = [raw]
    try {
      page = await follow(raw, hopWithCurl, curlVisited)
      visited.push(...curlVisited.slice(visited.length))
    } catch (error) {
      if (isSecurity(error)) throw error
      throw blocked([...visited, ...curlVisited], raw)
    }
  }
  if (!page.html || isChallenge(page.html, page.finalUrl)) throw blocked([...visited, page.finalUrl], raw)
  return { html: page.html.slice(0, 2000000), finalUrl: page.finalUrl }
}
