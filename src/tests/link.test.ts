// src/tests/link.test.ts
import { describe, expect, it } from 'vitest'
import { linkCandidates, resolveLink, storeAlias, unwrapLink } from '../../server/extractor/link'
import { nameFromUrl } from '../../server/extractor/slug'
import { storeFromUrl } from '../../server/extractor/heuristics'

const LIDER = 'https://www.lider.cl/ip/iPhone-18-Pro-Max-256GB-Glacier/00019595140957'
const MELI = 'https://www.mercadolibre.cl/samsung-galaxy-s26-256gb-black/p/MLC65560106?pdp_filters=item_id%3AMLC1968315203#origin=share'

describe('resolvedor central de links', () => {
  it('acepta links de Lider y obtiene tienda y nombre desde el slug', () => {
    expect(resolveLink(LIDER)).toMatchObject({ url: LIDER, store: 'Lider', short: false })
    expect(nameFromUrl(LIDER)).toBe('IPhone 18 Pro Max 256GB Glacier')
    expect(storeFromUrl(LIDER)).toBe('Lider')
  })

  it('acepta links de Mercado Libre y extrae el nombre del slug', () => {
    expect(resolveLink(MELI)).toMatchObject({ url: MELI, store: 'Mercadolibre', short: false })
    expect(nameFromUrl(MELI)).toBe('Samsung Galaxy S26 256gb Black')
    expect(storeFromUrl(MELI)).toBe('Mercadolibre')
  })

  it('desenvuelve redirects de verificación con go= y conserva la tienda', () => {
    const wrapped = `https://www.mercadolibre.cl/gz/account-verification?go=${encodeURIComponent(MELI)}`
    expect(unwrapLink(wrapped)).toBe(MELI)
    expect(resolveLink(wrapped)).toMatchObject({ url: MELI, store: 'Mercadolibre' })
    expect(nameFromUrl(wrapped)).toBe('Samsung Galaxy S26 256gb Black')
  })

  it('reconoce meli.la como link corto sin nombre inventado', () => {
    const short = resolveLink('https://meli.la/2LG4Tww')
    expect(short).toMatchObject({ url: 'https://meli.la/2LG4Tww', store: 'Mercadolibre', short: true })
    expect(nameFromUrl(short.url)).toBe('')
    expect(storeAlias('https://www.lider.cl/ip/x/1')).toBe('Lider')
  })

  it('limpia el nombre en links de artículo de Mercado Libre', () => {
    expect(nameFromUrl('https://articulo.mercadolibre.cl/MLC-1968315203-samsung-galaxy-s26-256gb-black-_JM')).toBe('Samsung Galaxy S26 256gb Black')
    expect(nameFromUrl('https://www.mercadolibre.cl/MLC-1968315203-samsung-galaxy-s26-256gb-black-_JM')).toBe('Samsung Galaxy S26 256gb Black')
  })

  it('no inventa nombre con un id de Mercado Libre ni con slugs basura', () => {
    expect(nameFromUrl('https://www.mercadolibre.cl/p/MLC65560106')).toBe('')
    expect(nameFromUrl('https://www.mercadolibre.cl/items/MLC65560106')).toBe('')
    expect(nameFromUrl('https://www.lider.cl/ip/Robot-or-human/0001')).toBe('')
    expect(nameFromUrl('https://www.mercadolibre.cl/gz/account-verification?go=https%3A%2F%2Fwww.mercadolibre.cl%2Fp%2FMLC65560106')).toBe('')
  })

  it('propone candidatos con la URL original, desenvuelta y las visitadas', () => {
    const wrapped = `https://www.mercadolibre.cl/gz/account-verification?go=${encodeURIComponent(MELI)}`
    const candidates = linkCandidates('https://meli.la/2LG4Tww', [wrapped])
    expect(candidates).toContain('https://meli.la/2LG4Tww')
    expect(candidates).toContain(wrapped)
    expect(candidates).toContain(MELI)
  })
})
