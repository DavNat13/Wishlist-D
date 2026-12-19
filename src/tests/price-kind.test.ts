// src/tests/price-kind.test.ts
import { describe, expect, it, vi } from 'vitest'
import * as falabella from '../../server/market/falabella.js'
import { getHtml } from '../../server/market/http.js'
import { kindForDiscount, labelForKind } from '../../server/market/priceKind.js'

vi.mock('../../server/market/http.js', async (original) => ({
  ...await original<typeof import('../../server/market/http.js')>(),
  getHtml: vi.fn(),
}))

describe('condición publicada en Falabella', () => {
  it.each([
    [[{ type: 'normalPrice', price: ['20000'] }, { type: 'cmrPrice', price: ['15000'] }], 15000, 'card', 'Con tarjeta CMR'],
    [[{ type: 'eventPrice', price: ['17990'] }, { type: 'normalPrice', price: ['20000'] }], 17990, 'offer', 'Precio oferta'],
    [[{ type: 'normalPrice', price: ['20000'] }], 20000, 'normal', 'Precio normal'],
    [[{ type: 'internetPrice', price: ['17000'] }], 17000, 'offer', 'Precio oferta'],
    [[{ type: 'bancoPrice<script>', price: ['12000'] }], 12000, 'card', 'Con tarjeta'],
    [[{ type: 'cmrPrice', price: ['20000'] }, { type: 'eventPrice', price: ['15000'] }], 15000, 'offer', 'Precio oferta'],
    [[{ type: 'cmrPrice', price: ['abc'] }], null, 'unknown', ''],
  ])('elige mínimo válido y no inventa tarjeta: %j', async (prices, price, priceKind, priceLabel) => {
    const data = { props: { pageProps: { productData: { name: 'Producto', variants: [{ prices }] } } } }
    vi.mocked(getHtml).mockResolvedValue(`<script id="__NEXT_DATA__">${JSON.stringify(data)}</script>`)
    expect(await falabella.readFalabella('https://www.falabella.com/producto')).toMatchObject({ price, priceKind, priceLabel })
  })
})

describe('clasificación sin evidencia de tarjeta', () => {
  it.each([
    [1000, 1500, 'offer'], [1000, 1000, 'normal'], [1000, null, 'unknown'],
    [null, 1500, 'unknown'], [1000, 500, 'unknown'],
  ] as const)('%s frente a %s es %s', (price, normal, expected) => {
    expect(kindForDiscount(price, normal)).toBe(expected)
  })
  it('sanea y limita etiquetas', () => {
    expect(labelForKind('card', '<script>')).not.toMatch(/[<>]/)
    expect(labelForKind('card', 'á'.repeat(80)).length).toBeLessThanOrEqual(40)
    expect(labelForKind('unknown')).toBe('')
  })
  it('exporta selección de precios y descarta entradas inválidas', () => {
    expect(falabella.pickPrices([{ type: 'cmrPrice', price: ['0'] }, { type: 'normalPrice', price: ['20000'] }]))
      .toEqual({ price: 20000, normal: null, priceKind: 'normal', priceLabel: 'Precio normal' })
  })
})
