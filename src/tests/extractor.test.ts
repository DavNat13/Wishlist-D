// src/tests/extractor.test.ts
import { describe, expect, it } from 'vitest'
import { fromJsonLd } from '../../server/extractor/jsonld'
import { fromOpenGraph } from '../../server/extractor/opengraph'
import { nameFromUrl } from '../../server/extractor/slug'
import { buildSpecs } from '../../server/extractor/specMerge'
import { fromSpecTables } from '../../server/extractor/specTables'

const PRODUCT = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'BreadcrumbList' },
    {
      '@type': 'Product',
      name: 'Notebook Victus 15',
      image: ['https://cdn.tienda.cl/victus.jpg'],
      brand: { '@type': 'Brand', name: 'HP' },
      offers: { '@type': 'Offer', price: '1.099.990', priceCurrency: 'CLP' },
      additionalProperty: [{ name: 'Memoria RAM', value: '16 GB' }],
    },
  ],
}

const HTML = `<html><head>
<meta content="Victus OG" property="og:title">
<meta property="og:image" content="https://cdn.tienda.cl/og.jpg">
<meta property="product:price:amount" content="999990">
<script type="application/ld+json">${JSON.stringify(PRODUCT)}</script>
</head><body><table><tr><th>Procesador</th><td>AMD Ryzen 7</td></tr></table></body></html>`

describe('extractor', () => {
  it('lee JSON-LD dentro de @graph', () => {
    const data = fromJsonLd(HTML)
    expect(data).toMatchObject({
      name: 'Notebook Victus 15',
      image: 'https://cdn.tienda.cl/victus.jpg',
      price: 1099990,
      currency: 'CLP',
      brand: 'HP',
    })
  })

  it('lee OpenGraph con atributos en cualquier orden', () => {
    expect(fromOpenGraph(HTML)).toMatchObject({ name: 'Victus OG', image: 'https://cdn.tienda.cl/og.jpg', price: 999990 })
  })

  it('combina especificaciones según el tipo', () => {
    const specs = buildSpecs('laptop', [fromJsonLd(HTML).specs ?? {}, fromSpecTables(HTML)])
    expect(specs).toEqual([
      { label: 'Marca', value: 'HP' },
      { label: 'Procesador', value: 'AMD Ryzen 7' },
      { label: 'RAM', value: '16 GB' },
    ])
  })

  it('arma un nombre desde la URL', () => {
    expect(nameFromUrl('https://www.falabella.com/product/123/celular-samsung-galaxy-5g-256-gb/123')).toBe('Celular Samsung Galaxy 5G 256 GB')
  })

  it('lee el costo de despacho desde shippingDetails cuando la tienda lo publica', () => {
    const withShipping = (shippingDetails: unknown) => `<script type="application/ld+json">${JSON.stringify({
      '@type': 'Product', name: 'Producto',
      offers: { '@type': 'Offer', price: '19990', priceCurrency: 'CLP', shippingDetails },
    })}</script>`
    expect(fromJsonLd(withShipping({ '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: '4990' } })).shipping).toBe(4990)
    expect(fromJsonLd(withShipping([{ shippingRate: { value: 0 } }])).shipping).toBe(0)
    expect(fromJsonLd(withShipping(undefined)).shipping).toBeUndefined()
  })
})
