// src/tests/guard.test.ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchPage } from '../../server/extractor/fetchPage'
import { resolvePublic } from '../../server/extractor/guard'
import { safeUrl } from '../../server/routes/itemFields'

describe('resolvePublic', () => {
  it.each([
    'http://127.0.0.1/',
    'http://2130706433/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://10.0.0.5/',
    'http://192.168.1.1/',
    'http://169.254.169.254/latest/meta-data',
    'http://localhost/',
    'http://impresora.local/',
  ])('rechaza %s', async (url) => {
    await expect(resolvePublic(url)).rejects.toThrow('host_not_allowed')
  })

  it('rechaza otros protocolos y puertos', async () => {
    await expect(resolvePublic('file:///C:/Windows/win.ini')).rejects.toThrow('protocol_not_allowed')
    await expect(resolvePublic('http://8.8.8.8:3001/')).rejects.toThrow('port_not_allowed')
  })

  it('acepta una IP pública', async () => {
    await expect(resolvePublic('https://8.8.8.8/')).resolves.toMatchObject({ address: '8.8.8.8', port: 443 })
  })
})

describe('fetchPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('no sigue una redirección hacia la red interna', async () => {
    const fake = vi.fn(async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/admin' } }))
    vi.stubGlobal('fetch', fake)
    await expect(fetchPage('https://8.8.8.8/')).rejects.toThrow('host_not_allowed')
    expect(fake).toHaveBeenCalledTimes(1)
  })
})

describe('safeUrl', () => {
  it('descarta javascript: y acepta http(s)', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('')
    expect(safeUrl('https://tienda.cl/p?id=1')).toBe('https://tienda.cl/p?id=1')
    expect(safeUrl('//cdn.tienda.cl/a.jpg', true)).toBe('https://cdn.tienda.cl/a.jpg')
  })

  it('solo acepta /uploads en imágenes', () => {
    expect(safeUrl('/uploads/abc.png', true)).toBe('/uploads/abc.png')
    expect(safeUrl('/uploads/abc.png')).toBe('')
    expect(safeUrl('/uploads/../.env', true)).toBe('')
  })
})
