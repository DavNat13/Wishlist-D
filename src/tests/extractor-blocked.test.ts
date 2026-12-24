// src/tests/extractor-blocked.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../server/extractor/fetchPage.js', () => {
  class BlockedPageError extends Error {
    finalUrl: string

    constructor(finalUrl: string) {
      super('blocked')
      this.finalUrl = finalUrl
    }
  }
  return { fetchPage: vi.fn(), BlockedPageError }
})

const { extractPreview } = await import('../../server/extractor/index.js')
const { fetchPage, BlockedPageError } = await import('../../server/extractor/fetchPage.js')

beforeEach(() => {
  vi.mocked(fetchPage).mockReset()
})

describe('preview cuando la tienda bloquea la lectura', () => {
  it('rescata el nombre desde el slug y la tienda desde el redirect', async () => {
    vi.mocked(fetchPage).mockRejectedValue(new BlockedPageError('https://www.mercadolibre.cl/gz/account-verification?go=x'))
    const result = await extractPreview('https://www.mercadolibre.cl/samsung-galaxy-s26-256gb-black/p/MLC65560106?pdp_filters=item_id%3AMLC1968315203')
    expect(result).toMatchObject({
      name: 'Samsung Galaxy S26 256gb Black',
      price: null,
      store: 'Mercadolibre',
      productType: 'phone',
      partial: true,
      source: 'slug',
    })
  })

  it('no inventa nombre cuando el link corto no trae slug', async () => {
    vi.mocked(fetchPage).mockRejectedValue(new BlockedPageError('https://www.mercadolibre.cl/gz/account-verification?go=https%3A%2F%2Fwww.mercadolibre.cl%2Fp%2FMLC65560106'))
    const result = await extractPreview('https://meli.la/2LG4Tww')
    expect(result).toMatchObject({ name: '', price: null, store: 'Mercadolibre', partial: true, needsName: true })
  })

  it('rescata el nombre desde el slug de Lider y descarta títulos placeholder', async () => {
    const lider = 'https://www.lider.cl/ip/iPhone-18-Pro-Max-256GB-Glacier/00019595140957'
    vi.mocked(fetchPage).mockRejectedValue(new BlockedPageError('https://www.lider.cl/blocked'))
    const blocked = await extractPreview(lider)
    expect(blocked).toMatchObject({
      name: 'IPhone 18 Pro Max 256GB Glacier', price: null, store: 'Lider', partial: true, source: 'slug',
    })
    vi.mocked(fetchPage).mockResolvedValue({
      html: '<html><head><title>Robot or human?</title></head><body></body></html>',
      finalUrl: 'https://www.mercadolibre.cl/p/MLC65560106',
    })
    const placeholder = await extractPreview('https://www.mercadolibre.cl/p/MLC65560106')
    expect(placeholder).toMatchObject({ name: '', needsName: true })
  })
})
