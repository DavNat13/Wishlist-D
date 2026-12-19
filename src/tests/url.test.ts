// src/tests/url.test.ts
import { describe, expect, it } from 'vitest'
import { findDuplicateUrl, normalizeUrl } from '../../shared/url'

describe('normalizeUrl', () => {
  it('iguala host, esquema, barra final, fragmento y seguimiento', () => {
    expect(normalizeUrl('https://WWW.Tienda.cl/p/1/?utm_source=ig&color=red#foto'))
      .toBe(normalizeUrl('https://tienda.cl/p/1?color=red'))
    expect(normalizeUrl('HTTPS://WWW.TIENDA.CL/p/1')).toBe('https://tienda.cl/p/1')
  })

  it('conserva parámetros relevantes e ignora fbclid y gclid', () => {
    expect(normalizeUrl('https://tienda.cl/p?id=2')).not.toBe(normalizeUrl('https://tienda.cl/p?id=3'))
    expect(normalizeUrl('https://tienda.cl/p?fbclid=abc&gclid=def&color=red'))
      .toBe(normalizeUrl('https://tienda.cl/p?color=red'))
    expect(normalizeUrl('https://tienda.cl/p?a=1&b=2')).toBe(normalizeUrl('https://tienda.cl/p?b=2&a=1'))
  })

  it('rechaza esquemas no http y valores vacíos', () => {
    expect(normalizeUrl('javascript:alert(1)')).toBe('')
    expect(normalizeUrl('ftp://tienda.cl/p')).toBe('')
    expect(normalizeUrl('   ')).toBe('')
  })
})

describe('findDuplicateUrl', () => {
  const items = [
    { id: 'a', name: 'Zapatillas', url: 'https://www.Tienda.cl/p/1/?utm_source=ig#foto' },
    { id: 'b', name: 'Pantalón', url: 'https://tienda.cl/p/2' },
  ]

  it('encuentra el duplicado por URL normalizada', () => {
    expect(findDuplicateUrl(items, 'https://tienda.cl/p/1')).toEqual({ id: 'a', name: 'Zapatillas' })
  })

  it('devuelve null si no hay coincidencia o la URL es inválida', () => {
    expect(findDuplicateUrl(items, 'https://tienda.cl/p/3')).toBeNull()
    expect(findDuplicateUrl(items, 'javascript:alert(1)')).toBeNull()
  })
})
