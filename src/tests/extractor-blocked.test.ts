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
    expect(result).toMatchObject({ name: '', price: null, store: 'Mercadolibre', partial: true })
  })
})
