// src/tests/resilience.test.ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Offer } from '../../server/market/types'

vi.mock('../../server/extractor/guard', () => ({
  resolvePublic: async (url: string) => {
    if (url.includes('blocked')) throw new Error('host_not_allowed')
    return { url, host: 'ejemplo.cl' }
  },
}))

const { getJson, isRetryableError, retryDelay } = await import('../../server/market/http')
const { settleSources } = await import('../../server/market/compare')

function offer(store = 'A'): Offer {
  return { store, title: store, price: 1000, normalPrice: null, url: `https://${store}.cl/1`, image: '', available: true, source: 'shopify' }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('errores y retroceso', () => {
  it('no reintenta errores del guard SSRF ni otros fatales', () => {
    for (const code of ['host_not_allowed', 'protocol_not_allowed', 'port_not_allowed', 'invalid_url', 'dns_failed']) {
      expect(isRetryableError(new Error(code))).toBe(false)
    }
    expect(isRetryableError(new Error('fetch failed'))).toBe(true)
    expect(isRetryableError(new DOMException('timeout', 'TimeoutError'))).toBe(true)
  })

  it('duplica el retroceso por intento', () => {
    expect(retryDelay(0, 100)).toBe(100)
    expect(retryDelay(2, 100)).toBe(400)
  })
})

describe('settleSources', () => {
  it('separa ofertas exitosas de las fuentes fallidas', async () => {
    const result = await settleSources([
      ['A', Promise.resolve([offer('A')])],
      ['B', Promise.reject(new Error('x'))],
      ['C', Promise.reject(new Error('y'))],
    ])
    expect(result.offers).toHaveLength(1)
    expect(result.offers[0].store).toBe('A')
    expect(result.failed).toEqual(['B', 'C'])
  })

  it('devuelve lista vacía y todas las fuentes cuando todas fallan', async () => {
    const result = await settleSources([
      ['A', Promise.reject(new Error('x'))],
      ['B', Promise.reject(new Error('y'))],
    ])
    expect(result.offers).toEqual([])
    expect(result.failed).toEqual(['A', 'B'])
  })
})

describe('reintentos HTTP', () => {
  it('reintenta un error de red y devuelve el JSON', async () => {
    vi.stubEnv('MARKET_RETRY_MS', '0')
    const fake = vi.fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    vi.stubGlobal('fetch', fake)
    await expect(getJson('https://ejemplo.cl/data')).resolves.toEqual({ ok: true })
    expect(fake).toHaveBeenCalledTimes(2)
  })

  it('reintenta 5xx y no reintenta 4xx', async () => {
    vi.stubEnv('MARKET_RETRY_MS', '0')
    const serverError = vi.fn()
      .mockResolvedValueOnce(new Response('error', { status: 500 }))
      .mockResolvedValueOnce(new Response('{"ok":1}', { status: 200 }))
    vi.stubGlobal('fetch', serverError)
    await expect(getJson('https://ejemplo.cl/data')).resolves.toEqual({ ok: 1 })
    expect(serverError).toHaveBeenCalledTimes(2)
    const notFound = vi.fn(async () => new Response('no', { status: 404 }))
    vi.stubGlobal('fetch', notFound)
    await expect(getJson('https://ejemplo.cl/no')).rejects.toThrow('http_404')
    expect(notFound).toHaveBeenCalledTimes(1)
  })

  it('no reintenta ni llama a fetch ante un bloqueo SSRF', async () => {
    const fake = vi.fn()
    vi.stubGlobal('fetch', fake)
    await expect(getJson('https://blocked.cl/x')).rejects.toThrow('host_not_allowed')
    expect(fake).not.toHaveBeenCalled()
  })
})
