// server/extractor/pinned.ts
import { execFile } from 'node:child_process'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import type { LookupFunction } from 'node:net'
import { promisify } from 'node:util'
import type { Target } from './guard.js'

const run = promisify(execFile)
const MAX_BYTES = 5_000_000
export const MARK = '\n__WL_META__'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const ACCEPT = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
const LANGUAGE = 'es-CL,es;q=0.9,en;q=0.8'

export interface Hop {
  status: number
  location: string
  html: string
}

function pinnedLookup(target: Target): LookupFunction {
  const family = isIP(target.address)
  return (_host, options, callback) => {
    if (options.all) callback(null, [{ address: target.address, family }])
    else callback(null, target.address, family)
  }
}

export function hopWithFetch(target: Target): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const secure = target.url.protocol === 'https:'
    const client = secure ? https : http
    const req = client.request({
      protocol: target.url.protocol,
      hostname: target.host,
      port: target.port,
      path: `${target.url.pathname}${target.url.search}`,
      method: 'GET',
      headers: {
        'User-Agent': UA,
        'Accept-Language': LANGUAGE,
        Accept: ACCEPT,
        'Accept-Encoding': 'identity',
      },
      lookup: pinnedLookup(target),
      ...(secure ? { servername: target.host } : {}),
    }, (res) => {
      const status = res.statusCode ?? 0
      if (status >= 300 && status < 400) {
        res.resume()
        resolve({ status, location: String(res.headers.location ?? ''), html: '' })
        return
      }
      if (status < 200 || status >= 300) {
        res.resume()
        reject(new Error(`status_${status}`))
        return
      }
      if (!String(res.headers['content-type'] ?? '').includes('text/html')) {
        res.resume()
        reject(new Error('not_html'))
        return
      }
      const chunks: Buffer[] = []
      let size = 0
      res.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > MAX_BYTES) {
          req.destroy(new Error('too_large'))
          return
        }
        chunks.push(chunk)
      })
      res.on('end', () => resolve({ status, location: '', html: Buffer.concat(chunks).toString('utf8') }))
      res.on('error', reject)
    })
    req.setTimeout(7000, () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end()
  })
}

export async function hopWithCurl(target: Target): Promise<Hop> {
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
