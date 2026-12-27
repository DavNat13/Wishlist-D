// src/tests/ml-catalog.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { soloSpecs } from '../../server/market/soloSpecs'

const market = vi.hoisted(() => ({ findProduct: vi.fn(), offersFor: vi.fn() }))

vi.mock('../../server/extractor/fetchPage.js', () => {
  class BlockedPageError extends Error {
    finalUrl: string
    urls: string[]

    constructor(finalUrl: string) {
      super('blocked')
      this.finalUrl = finalUrl
      this.urls = [finalUrl]
    }
  }
  return { fetchPage: vi.fn(async () => { throw new BlockedPageError('https://www.mercadolibre.cl/gz/account-verification?go=x') }), BlockedPageError }
})

vi.mock('../../server/market/solotodo.js', () => ({
  supports: () => true,
  findProduct: market.findProduct,
  offersFor: market.offersFor,
}))

const { readProduct } = await import('../../server/market/reader.js')

const S26 = 'https://www.mercadolibre.cl/samsung-galaxy-s26-256gb-black/p/MLC65560106?product_trigger_id=MLC65560101&pdp_filters=item_id%3AMLC1968315203&applied_product_filters=MLC65560106&from=gshop&picker=true'

beforeEach(() => {
  market.findProduct.mockReset()
  market.offersFor.mockReset()
})

describe('links de catálogo de Mercado Libre', () => {
  it('completa especificaciones y marca del S26 desde SoloToDo cuando la página bloquea', async () => {
    market.findProduct.mockResolvedValue({
      id: 382346,
      name: 'Samsung Galaxy S26 (S942B / 256 GB / 12 GB / Black)',
      image: 'https://media.solotodo.com/s26.png',
      score: 1,
      brand: 'Samsung',
      specs: [
        { label: 'Marca', value: 'Samsung' },
        { label: 'Modelo', value: 'Galaxy S26' },
        { label: 'Almacenamiento', value: '256 GB' },
        { label: 'RAM', value: '12 GB' },
        { label: 'Pantalla', value: '6.3"' },
        { label: 'Batería', value: '4300 mAh' },
        { label: 'Color', value: 'Black' },
        { label: 'Conectividad', value: '5G' },
      ],
    })
    market.offersFor.mockResolvedValue([])
    const result = await readProduct(S26)
    expect(result).toMatchObject({
      name: 'Samsung Galaxy S26 256gb Black',
      store: 'Mercadolibre',
      brand: 'Samsung',
      marketRef: 'solotodo:382346',
      price: null,
      partial: true,
    })
    expect(result.specs).toEqual(expect.arrayContaining([
      { label: 'Marca', value: 'Samsung' },
      { label: 'Modelo', value: 'Galaxy S26' },
      { label: 'Almacenamiento', value: '256 GB' },
      { label: 'RAM', value: '12 GB' },
      { label: 'Pantalla', value: '6.3"' },
      { label: 'Batería', value: '4300 mAh' },
      { label: 'Color', value: 'Black' },
      { label: 'Conectividad', value: '5G' },
    ]))
  })

  it('mapea las fichas técnicas crudas de SoloToDo a los campos del esquema', () => {
    const phone = soloSpecs({
      brand_unicode: 'Samsung',
      base_model_name: 'Samsung Galaxy S26',
      internal_storage_unicode: '256 GB',
      ram_unicode: '12 GB',
      screen_size_unicode: '6.3"',
      pretty_battery: '4300 mAh',
      color_unicode: 'Black',
      network_generation_unicode: '5G',
    }, 'phone', 'Samsung Galaxy S26 256gb Black')
    expect(phone).toEqual([
      { label: 'Marca', value: 'Samsung' },
      { label: 'Modelo', value: 'Galaxy S26' },
      { label: 'Almacenamiento', value: '256 GB' },
      { label: 'RAM', value: '12 GB' },
      { label: 'Pantalla', value: '6.3"' },
      { label: 'Batería', value: '4300 mAh' },
      { label: 'Color', value: 'Black' },
      { label: 'Conectividad', value: '5G' },
    ])
    const laptop = soloSpecs({
      brand_unicode: 'Acer',
      family_unicode: 'Acer Aspire',
      processor_unicode: 'Intel Core i5',
      ram_quantity_unicode: '16 GB',
      storage_drive: [{ capacity_unicode: '512 GB' }],
      screen_size_unicode: '15.6"',
      processor_gpu_unicode: 'Intel Iris Xe',
      operating_system_unicode: 'Windows 11',
    }, 'laptop')
    expect(laptop).toEqual(expect.arrayContaining([
      { label: 'Marca', value: 'Acer' },
      { label: 'Procesador', value: 'Intel Core i5' },
      { label: 'RAM', value: '16 GB' },
      { label: 'Almacenamiento', value: '512 GB' },
      { label: 'Pantalla', value: '15.6"' },
      { label: 'Gráficos', value: 'Intel Iris Xe' },
      { label: 'Sistema', value: 'Windows 11' },
    ]))
  })
})
