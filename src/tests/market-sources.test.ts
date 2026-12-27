// src/tests/market-sources.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getHtml, getJson } from '../../server/market/http.js'

vi.mock('../../server/market/http.js', async (original) => ({
  ...await original<typeof import('../../server/market/http.js')>(),
  getHtml: vi.fn(), getJson: vi.fn(),
}))

const { vtexStores } = await import('../../server/market/vtex.js')
const { sodimac } = await import('../../server/market/sodimac.js')
const { easy } = await import('../../server/market/easy.js')
const { abc } = await import('../../server/market/abc.js')
const { retail } = await import('../../server/market/retail.js')
const { settleSources } = await import('../../server/market/compare.js')
const { cached, clearMarketCache } = await import('../../server/market/cache.js')

function nextHtml(data: unknown): string {
  return `<script id="__NEXT_DATA__">${JSON.stringify(data)}</script>`
}

const listing = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'ItemList',
  itemListElement: [{ name: 'Producto', url: '/p', offers: { price: 1000, highPrice: 1500 } }],
})}</script>`

beforeEach(() => {
  vi.clearAllMocks()
  clearMarketCache()
})

describe('lectores de tiendas nuevas', () => {
  it('VTEX lee precio, oferta y vendedor', async () => {
    vi.mocked(getJson).mockResolvedValue([{
      productName: 'Taladro Percutor Skil 6604', brand: 'Skil', link: 'https://www.construplaza.cl/taladro/p',
      items: [{
        images: [{ imageUrl: 'https://img.cl/1.jpg' }],
        sellers: [
          { sellerId: '9', sellerName: 'Externo', commertialOffer: { Price: 50000, ListPrice: 60000, IsAvailable: true } },
          { sellerId: '1', sellerName: 'Construplaza', sellerDefault: true, commertialOffer: { Price: 34459, ListPrice: 42890, IsAvailable: true } },
        ],
      }],
    }])
    expect(await vtexStores.search('taladro', 'other')).toMatchObject([{
      store: 'Construplaza', price: 34459, normalPrice: 42890, priceKind: 'offer', marketplace: false,
      url: 'https://www.construplaza.cl/taladro/p', image: 'https://img.cl/1.jpg',
    }])
  })

  it('Sodimac lee __NEXT_DATA__ y distingue tarjeta CMR', async () => {
    const results = [{
      displayName: 'Kit Taladro', brand: 'MAKITA', url: 'https://www.sodimac.cl/p/1', mediaUrls: ['https://img.cl/2.jpg'],
      prices: [
        { type: 'cmrPrice', price: ['159.990'] },
        { type: 'internetPrice', price: ['174.990'] },
        { type: 'normalPrice', price: ['299.990'], crossed: true },
      ],
      sellerId: 'SC759DE', sellerName: 'Tus Herramientas',
    }]
    vi.mocked(getHtml).mockResolvedValue(nextHtml({ props: { pageProps: { results } } }))
    expect(await sodimac.search('taladro', 'other')).toMatchObject([{
      store: 'Sodimac', title: 'MAKITA Kit Taladro', price: 159990, normalPrice: 299990,
      priceKind: 'card', priceLabel: 'Con tarjeta CMR', marketplace: true, seller: 'Tus Herramientas',
    }])
  })

  it('Easy lee serverProductsResponse y arma la URL', async () => {
    const productList = [{
      productName: 'Taladro Einhell', linkText: 'taladro-einhell-1311876/p', imageUrl: 'https://img.cl/3.jpg',
      availableQuantity: 2, isMarketplace: false, seller: '', price: { normalPrice: 79990, offerPrice: 49990 },
    }]
    vi.mocked(getHtml).mockResolvedValue(nextHtml({ props: { pageProps: { serverProductsResponse: { productList } } } }))
    expect(await easy.search('taladro', 'other')).toMatchObject([{
      store: 'Easy', price: 49990, normalPrice: 79990, priceKind: 'offer',
      url: 'https://www.easy.cl/taladro-einhell-1311876/p', seller: 'Easy', marketplace: false,
    }])
  })

  it('ABC lee las tarjetas Demandware con precio y precio normal', async () => {
    const gtm = JSON.stringify({ ecommerce: { click: { products: [{ name: 'Zapatilla Ni&ntilde;a Converse', id: '619397', price: '14.500' }] } } })
      .replace(/"/g, '&quot;')
    const html = `<div data-gtm-click="${gtm}"><a href="/zapatilla-converse/619397.html"><img data-src="https://img.cl/4.jpg?a=1&amp;b=2">
      <span class="price-value" data-value="14500.0">$14.500</span>
      <p class="normal price js-normal-price"><span class="price-value" data-value="49990.0">$49.990</span></p></a></div>`
    vi.mocked(getHtml).mockResolvedValue(html)
    expect(await abc.search('zapatillas', 'shoes')).toMatchObject([{
      store: 'ABC', title: 'Zapatilla Niña Converse', price: 14500, normalPrice: 49990, priceKind: 'offer',
      url: 'https://www.abc.cl/zapatilla-converse/619397.html', image: 'https://img.cl/4.jpg?a=1&b=2',
    }])
  })
})

describe('fallas por tienda y timeouts', () => {
  it('retail informa solo la tienda que falló', async () => {
    vi.mocked(getHtml).mockImplementation(async (url) => {
      if (String(url).includes('paris.cl')) throw new Error('http_403')
      if (/jumbo\.cl|santaisabel\.cl/.test(String(url))) return '<html></html>'
      return listing
    })
    const failed: string[] = []
    const offers = await retail.search('producto', 'other', (source) => failed.push(source))
    expect(failed).toEqual(['Paris'])
    expect(offers).toMatchObject([{ store: 'Hites', priceKind: 'offer' }])
  })

  it('settleSources corta una fuente lenta y conserva las demás', async () => {
    const result = await settleSources([
      ['Lenta', new Promise(() => undefined)],
      ['Rápida', Promise.resolve([{ store: 'Rápida', title: 'x', price: 1, normalPrice: null, url: 'https://x.cl/1', image: '', available: true, source: 'retail' }])],
    ], 15)
    expect(result.failed).toEqual(['Lenta'])
    expect(result.offers).toHaveLength(1)
  })

  it('caché reutiliza resultados y no guarda vacíos', async () => {
    const load = vi.fn(async (): Promise<string[]> => ['ok'])
    expect(await cached('k', load)).toEqual(['ok'])
    expect(await cached('k', load)).toEqual(['ok'])
    expect(load).toHaveBeenCalledTimes(1)
    const empty = vi.fn(async (): Promise<string[]> => [])
    await cached('vacío', empty, (value) => value.length > 0)
    await cached('vacío', empty, (value) => value.length > 0)
    expect(empty).toHaveBeenCalledTimes(2)
  })
})
