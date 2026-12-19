// src/tests/price-kind-reader.test.ts
import { beforeEach, expect, it, vi } from 'vitest'
import { readProduct } from '../../server/market/reader.js'
import { extractPreview } from '../../server/extractor/index.js'
import { getHtml, getJson } from '../../server/market/http.js'

vi.mock('../../server/extractor/index.js', () => ({ extractPreview: vi.fn() }))
vi.mock('../../server/market/http.js', async (original) => ({
  ...await original<typeof import('../../server/market/http.js')>(),
  getHtml: vi.fn(), getJson: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(extractPreview).mockResolvedValue({
    name: 'Silla', price: 1000, image: '', store: 'Tienda', currency: 'CLP',
    sizeSystem: 'none', productType: 'other', specs: [], source: 'auto', partial: false,
  })
})

it('devuelve unknown para precio genérico sin comparación', async () => {
  expect(await readProduct('https://example.com/silla')).toMatchObject({ priceKind: 'unknown', priceLabel: '' })
})

it('clasifica comparación genérica si existe', async () => {
  const generic = await extractPreview('https://example.com/silla')
  vi.mocked(extractPreview).mockResolvedValue({ ...generic, ...{ normalPrice: 1500 } })
  expect(await readProduct('https://example.com/silla')).toMatchObject({ priceKind: 'offer', priceLabel: 'Precio oferta' })
})

it('conserva evidencia tarjeta de lectura directa', async () => {
  const productData = { name: 'Silla', variants: [{ prices: [{ type: 'cmrPrice', price: ['1500'] }] }] }
  vi.mocked(getHtml).mockResolvedValue(`<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { productData } } })}</script>`)
  expect(await readProduct('https://www.falabella.com/silla')).toMatchObject({ price: 1500, priceKind: 'card', priceLabel: 'Con tarjeta CMR' })
})

it('completa condición desde SoloTodo si no hay precio propio', async () => {
  const generic = await extractPreview('https://example.com/p')
  vi.mocked(extractPreview).mockResolvedValue({ ...generic, name: 'Samsung Galaxy S24', productType: 'phone', price: null })
  vi.mocked(getJson).mockImplementation(async (url) => {
    if (String(url).includes('/categories/')) return [{ id: 1, name: 'Celulares' }]
    if (String(url).includes('/stores/')) return [{ id: 1, name: 'Tienda' }]
    if (String(url).includes('/available_entities/')) return { results: [{ entities: [{
      name: 'Samsung Galaxy S24', store_id: 1, external_url: 'https://example.com/p', condition: 'NewCondition', cell_plan: null,
      active_registry: { is_available: true, offer_price: '1000', normal_price: '1500' },
    }] }] }
    return { results: [{ id: 1, name: 'Samsung Galaxy S24', picture_url: '' }] }
  })
  expect(await readProduct('https://example.com/p')).toMatchObject({ price: 1000, priceKind: 'offer', priceLabel: 'Precio oferta' })
})
