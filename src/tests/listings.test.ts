// src/tests/listings.test.ts
import { describe, expect, it } from 'vitest'
import { bestPerSeller } from '../../server/market/compare'
import { listingsFrom } from '../../server/market/listings'
import type { Offer } from '../../server/market/types'

const LIST = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Duramo RC2 Hombre Azul', item: { '@type': 'Product', name: 'Duramo RC2 Hombre Azul', url: '/p/1.html', offers: { '@type': 'Offer', price: 24990 } } },
    { '@type': 'ListItem', position: 2, name: 'Duramo RC2 Mujer', item: { '@type': 'Product', name: 'Duramo RC2 Mujer', url: 'https://tienda.cl/p/2.html', offers: { '@type': 'Offer', price: '29.990' } } },
  ],
}

describe('listingsFrom', () => {
  it('lee un ItemList en JSON-LD', () => {
    const html = `<script type="application/ld+json">${JSON.stringify(LIST)}</script>`
    const list = listingsFrom(html, 'https://tienda.cl/search?q=x')
    expect(list.map((entry) => [entry.url, entry.price])).toEqual([['https://tienda.cl/p/1.html', 24990], ['https://tienda.cl/p/2.html', 29990]])
  })

  it('lee un ItemList escondido en los datos de Next.js', () => {
    const payload = JSON.stringify(`257:T25e6,{"@context":"https://schema.org","@type":"WebPage","mainEntity":${JSON.stringify(LIST)}}`)
    const html = `<script>self.__next_f.push([1,${payload}])</script>`
    expect(listingsFrom(html, 'https://www.paris.cl/')).toHaveLength(2)
  })
})

function offer(store: string, seller: string, title: string, price: number): Offer {
  return { store, seller, title, price, normalPrice: null, url: `https://${store}.cl/${title}/${price}`, image: '', available: true, source: 'retail' }
}

describe('bestPerSeller', () => {
  it('deja una oferta por tienda y vendedor solo del producto exacto', () => {
    const name = 'Zapatilla Running Adidas Duramo Rc2 Hombre Azul'
    const result = bestPerSeller(name, [
      offer('Falabella', 'Falabella', 'Adidas Duramo RC2 Running Hombre Negro', 29990),
      offer('Falabella', 'Falabella', 'Adidas Duramo RC2 Running Hombre Azul', 30990),
      offer('Falabella', 'Falabella', 'Adidas Duramo RC2 Running Hombre Rosado', 29990),
      offer('Falabella', 'Adidas', 'Adidas Duramo RC2 Running Hombre Negro', 29990),
      offer('Paris', 'Paris', 'Zapatilla Running Duramo RC2 Mujer', 25990),
      offer('Paris', 'Paris', 'Zapatilla Running Adidas Duramo RC2 Hombre Azul', 27990),
    ])
    expect(result.map((entry) => `${entry.offer.store}/${entry.offer.seller}/${entry.offer.price}`)).toEqual(['Paris/Paris/27990', 'Falabella/Falabella/30990'])
  })

  it('rechaza el mismo nombre de otra marca', () => {
    const result = bestPerSeller(
      'Primera Capa manga corta HeatGear® para hombre',
      [offer('Falabella', 'Forus', 'SPALDING Primera Capa Hombre Manga Corta Negro', 19990)],
      { brand: 'Under Armour', color: 'Negro', gender: 'Hombre' },
    )
    expect(result).toEqual([])
  })
})
