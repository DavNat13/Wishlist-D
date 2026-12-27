// src/tests/store-sources.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getHtml, getJson } from '../../server/market/http.js'

vi.mock('../../server/market/http.js', async (original) => ({
  ...await original<typeof import('../../server/market/http.js')>(),
  getHtml: vi.fn(), getJson: vi.fn(),
}))

const { retail, RETAIL_STORES } = await import('../../server/market/retail.js')
const { shopify, SHOPIFY_STORES } = await import('../../server/market/shopify.js')
const { vtexStores } = await import('../../server/market/vtex.js')

function listing(name: string, url: string, price: number): string {
  return `<script type="application/ld+json">${JSON.stringify({
    '@type': 'ItemList',
    itemListElement: [{ name, url, offers: { price } }],
  })}</script>`
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('nuevas tiendas accesibles', () => {
  it('Jumbo y Santa Isabel se buscan por /busqueda?ft= y leen su JSON-LD', async () => {
    expect(RETAIL_STORES.map((store) => store.name)).toEqual(expect.arrayContaining(['Jumbo', 'Santa Isabel', 'Paris', 'Hites']))
    vi.mocked(getHtml).mockImplementation(async (url) => {
      const target = String(url)
      if (target.includes('jumbo.cl')) return listing('Zapatilla Jumbo', 'https://www.jumbo.cl/zapatilla/p', 19990)
      if (target.includes('santaisabel.cl')) return listing('Zapatilla Santa', 'https://www.santaisabel.cl/zapatilla/p', 20990)
      return '<html></html>'
    })
    const failed: string[] = []
    const offers = await retail.search('zapatilla', 'shoes', (source) => failed.push(source))
    expect(getHtml).toHaveBeenCalledWith(expect.stringContaining('www.jumbo.cl/busqueda?ft=zapatilla'))
    expect(getHtml).toHaveBeenCalledWith(expect.stringContaining('www.santaisabel.cl/busqueda?ft=zapatilla'))
    expect(failed).toEqual([])
    expect(offers).toMatchObject([
      { store: 'Jumbo', title: 'Zapatilla Jumbo', price: 19990, url: 'https://www.jumbo.cl/zapatilla/p' },
      { store: 'Santa Isabel', title: 'Zapatilla Santa', price: 20990, url: 'https://www.santaisabel.cl/zapatilla/p' },
    ])
  })

  it('Shopify suma Columbia, B\'Soul, Rockford, Hush Puppies, Havaianas y Dockers', async () => {
    const hosts = SHOPIFY_STORES.map((store) => store.host)
    expect(hosts).toEqual(expect.arrayContaining([
      'www.columbiachile.cl', 'www.bsoul.com', 'www.rockford.cl', 'www.hushpuppies.cl', 'www.havaianas.cl', 'www.dockers.cl',
    ]))
    expect(hosts).not.toContain('www.brooks.cl')
    expect(hosts).not.toContain('www.puma.com')
    vi.mocked(getJson).mockResolvedValue({
      resources: { results: { products: [{
        title: 'Zapatilla Running Mujer', url: '/products/zapatilla-running', vendor: 'Brooks',
        price: '29990', compare_at_price_max: '39990', image: 'https://img.cl/zapatilla.jpg', available: true,
      }] } },
    })
    const offers = await shopify.search('zapatilla', 'shoes')
    expect(new Set(offers.map((offer) => offer.store))).toEqual(new Set([
      'Under Armour', 'Doite', 'Lippi', 'Merrell', 'Salomon', "B'Soul", 'Vans', 'Crocs', 'Bamers',
      'Columbia', 'Rockford', 'Hush Puppies', 'Havaianas', 'Dockers',
    ]))
    expect(offers[0]).toMatchObject({ price: 29990, normalPrice: 39990, priceKind: 'offer', source: 'shopify' })
    vi.mocked(getJson).mockClear()
    expect(await shopify.search('zapatilla', 'phone')).toEqual([])
    expect(getJson).not.toHaveBeenCalled()
  })

  it('Asics se integra como tienda VTEX y solo se consulta en sus tipos', async () => {
    vi.mocked(getJson).mockResolvedValue([{
      productName: 'Zapatillas ASICS Upcourt 6', brand: 'Asics', link: 'https://www.asics.cl/1071a104-105/p',
      items: [{
        images: [{ imageUrl: 'https://asicscl.vteximg.com.br/arquivos/ids/1.jpg' }],
        sellers: [{ sellerId: '1', sellerName: 'ASICS - ACL', sellerDefault: true, commertialOffer: { Price: 55992, ListPrice: 69990, IsAvailable: true } }],
      }],
    }])
    const offers = await vtexStores.search('zapatilla', 'shoes')
    expect(getJson).toHaveBeenCalledWith(expect.stringContaining('www.asics.cl/api/catalog_system/pub/products/search?ft=zapatilla'))
    expect(offers).toMatchObject([{
      store: 'Asics', title: 'Zapatillas ASICS Upcourt 6', price: 55992, normalPrice: 69990, priceKind: 'offer',
      marketplace: false, seller: 'ASICS - ACL', url: 'https://www.asics.cl/1071a104-105/p',
    }])
    vi.mocked(getJson).mockClear()
    vi.mocked(getJson).mockResolvedValue([])
    expect(await vtexStores.search('zapatilla', 'phone')).toEqual([])
    expect(getJson).not.toHaveBeenCalled()
    await vtexStores.search('taladro', 'other')
    expect(getJson).toHaveBeenCalledWith(expect.stringContaining('www.construplaza.cl'))
    expect(getJson).not.toHaveBeenCalledWith(expect.stringContaining('www.asics.cl'))
  })
})
