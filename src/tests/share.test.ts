// src/tests/share.test.ts
import { describe, expect, it } from 'vitest'
import { firstHttpUrl, readShare } from '../../shared/share'

describe('share target', () => {
  it('extrae la primera URL http(s) sin puntuación final', () => {
    expect(firstHttpUrl('Mira https://tienda.cl/p/1?utm_source=ig.')).toBe('https://tienda.cl/p/1?utm_source=ig')
  })

  it('rechaza esquemas no http, texto sin URL y URLs largas', () => {
    expect(firstHttpUrl('javascript:alert(1)')).toBe('')
    expect(firstHttpUrl('ftp://x')).toBe('')
    expect(firstHttpUrl('hola sin enlaces')).toBe('')
    expect(firstHttpUrl(`https://tienda.cl/${'a'.repeat(600)}`)).toBe('')
  })

  it('lee url o texto desde /share o query url', () => {
    expect(readShare({ pathname: '/share', search: '?text=Hola+https%3A%2F%2Ftienda.cl%2Fp%2F1' })).toBe('https://tienda.cl/p/1')
    expect(readShare({ pathname: '/', search: '?url=https%3A%2F%2Ftienda.cl%2Fp%2F2' })).toBe('https://tienda.cl/p/2')
    expect(readShare({ pathname: '/', search: '' })).toBe('')
  })

  it('prefiere url antes que text y title', () => {
    expect(readShare({
      pathname: '/share',
      search: '?url=https%3A%2F%2Ftienda.cl%2Fa&text=Ver+https%3A%2F%2Ftienda.cl%2Fb',
    })).toBe('https://tienda.cl/a')
  })
})
