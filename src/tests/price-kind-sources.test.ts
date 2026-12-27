// src/tests/price-kind-sources.test.ts
import { beforeEach, expect, it, vi } from 'vitest'
import { getHtml, getJson } from '../../server/market/http.js'
import { readShopify, shopify } from '../../server/market/shopify.js'
import { magento } from '../../server/market/magento.js'
import { offersFor } from '../../server/market/solotodo.js'
import { retail } from '../../server/market/retail.js'
import { listingsFrom } from '../../server/market/listings.js'
import { falabella } from '../../server/market/falabella.js'

vi.mock('../../server/market/http.js', async (original) => ({
  ...await original<typeof import('../../server/market/http.js')>(),
  getHtml: vi.fn(), getJson: vi.fn(),
}))

const offer = { priceKind: 'offer', priceLabel: 'Precio oferta' }
beforeEach(() => vi.clearAllMocks())

it('propaga condición explícita en búsqueda Falabella', async () => {
  const results = [{ displayName: 'Producto', url: 'https://www.falabella.com/p', prices: [{ type: 'cmrPrice', price: ['15000'] }] }]
  vi.mocked(getHtml).mockResolvedValue(`<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { results } } })}</script>`)
  expect(await falabella.search('producto', 'other')).toMatchObject([{ priceKind: 'card', priceLabel: 'Con tarjeta CMR' }])
})

it.each([200000, 100000, null])('Shopify directo usa comparación %s sin inferir tarjeta', async (compare) => {
  vi.mocked(getJson).mockResolvedValue({ title: 'Zapato', vendor: 'Marca', price: 100000, compare_at_price: compare, available: true })
  expect(await readShopify('https://example.com/products/zapato')).toMatchObject(compare === 200000
    ? offer : { priceKind: 'unknown', priceLabel: '' })
})

it('Shopify búsqueda propaga oferta', async () => {
  vi.mocked(getJson).mockResolvedValue({ resources: { results: { products: [{ title: 'Zapato', price: '1000', compare_at_price_max: '1500', url: '/products/zapato' }] } } })
  const results = await shopify.search('zapato', 'shoes')
  expect(results.length).toBeGreaterThan(0)
  for (const result of results) expect(result).toMatchObject(offer)
})

it('Magento propaga descuento', async () => {
  vi.mocked(getJson).mockResolvedValue({ data: { products: { items: [{
    name: 'Zapato', url_key: 'zapato', stock_status: 'IN_STOCK',
    price_range: { minimum_price: { final_price: { value: 1000 }, regular_price: { value: 1500 } } },
  }] } } })
  expect(await magento.search('zapato', 'shoes')).toMatchObject([offer])
})

it('SoloTodo distingue normal y oferta pero nunca tarjeta', async () => {
  vi.mocked(getJson).mockImplementation(async (url) => String(url).includes('/stores/')
    ? [{ id: 1, name: 'Tienda' }]
    : { results: [{ entities: [1000, 1500].map((normal, index) => ({
      store_id: 1, external_url: `https://example.com/${index}`, name: 'Producto', condition: 'NewCondition', cell_plan: null,
      active_registry: { is_available: true, offer_price: '1000', normal_price: String(normal) },
    })) }] })
  expect(await offersFor(1)).toMatchObject([{ priceKind: 'normal', priceLabel: 'Precio normal' }, offer])
})

it('listados y retail propagan descuento sin convertirlo en tarjeta', async () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@type': 'ItemList', itemListElement: [{ name: 'Producto', url: '/p', offers: { price: 1000, highPrice: 1500 } }],
  })}</script>`
  vi.mocked(getHtml).mockResolvedValue(html)
  expect(listingsFrom(html, 'https://example.com')).toMatchObject([offer])
  expect(await retail.search('producto', 'other')).toMatchObject([offer, offer, offer, offer])
})
