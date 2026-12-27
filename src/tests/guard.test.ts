// src/tests/guard.test.ts
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it, vi } from 'vitest'
import { fetchPage, follow } from '../../server/extractor/fetchPage'
import { resolvePublic } from '../../server/extractor/guard'
import { hopWithFetch } from '../../server/extractor/pinned'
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
  it('no sigue una redirección hacia la red interna', async () => {
    const fake = vi.fn(async () => ({ status: 302, location: 'http://127.0.0.1/admin', html: '' }))
    await expect(follow('https://8.8.8.8/', fake, [])).rejects.toThrow('host_not_allowed')
    expect(fake).toHaveBeenCalledTimes(1)
  })

  it('conecta a la IP fijada sin volver a resolver el host', async () => {
    let hostSeen = ''
    const server = createServer((req, res) => {
      hostSeen = req.headers.host ?? ''
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<html>ok</html>')
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const port = (server.address() as AddressInfo).port
    try {
      const url = new URL(`http://no-existe.invalid:${port}/x`)
      const hop = await hopWithFetch({ url, host: 'no-existe.invalid', address: '127.0.0.1', port })
      expect(hop).toEqual({ status: 200, location: '', html: '<html>ok</html>' })
      expect(hostSeen).toContain('no-existe.invalid')
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('rechaza un destino privado directo', async () => {
    await expect(fetchPage('https://127.0.0.1/')).rejects.toThrow('host_not_allowed')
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
