// src/tests/bulk-process.test.ts
import { describe, expect, it } from 'vitest'
import { processBulk } from '../components/BulkAdd/processBulk'
import { DuplicateError } from '../lib/api'
import type { Item, PreviewResult, State } from '../types'

const data: State = {
  version: 1, items: [],
  settings: { currency: 'CLP', monthlyBudget: 0, theme: 'light', categories: [] },
}
const product: PreviewResult = {
  name: '', price: 20, currency: 'USD', image: '', store: '',
  sizeSystem: 'none', productType: 'other', specs: [], source: '', partial: false,
}

describe('processBulk', () => {
  it('procesa secuencialmente, conserva cada línea y compara en segundo plano', async () => {
    const calls: string[] = []
    let current = data
    const result = await processBulk('https://shop.cl/a\nhttps://shop.cl/a\nbad\nhttps://shop.cl/b', {
      data,
      preview: async (url) => { calls.push(`preview:${url}`); return product },
      create: async (payload) => {
        calls.push(`create:${payload.url}`)
        expect(payload.name).toBe('shop.cl')
        expect(payload.price).toBe(0)
        current = { ...current, items: [...current.items, { ...payload, id: String(current.items.length) } as Item] }
        return current
      },
      onCompare: (id) => { calls.push(`compare:${id}`); return new Promise<void>(() => {}) },
    })
    expect(result.map((row) => row.status)).toEqual(['added', 'duplicate', 'error', 'added'])
    expect(calls).toEqual([
      'preview:https://shop.cl/a', 'create:https://shop.cl/a', 'compare:0',
      'preview:https://shop.cl/b', 'create:https://shop.cl/b', 'compare:1',
    ])
  })

  it('continúa tras errores de preview, duplicados del servidor y errores al crear', async () => {
    const result = await processBulk('https://shop.cl/a\nhttps://shop.cl/b\nhttps://shop.cl/c', {
      data,
      preview: async (url) => { if (url.endsWith('/a')) throw Error(); return product },
      create: async (payload) => {
        if (payload.url?.endsWith('/b')) throw new DuplicateError('existing', 'Existente')
        throw Error()
      },
      onCompare: () => {},
    })
    expect(result.map((row) => row.status)).toEqual(['error', 'duplicate', 'error'])
    expect(result[0].message).toBe('No pude leer el link')
    expect(result[1].name).toBe('Existente')
  })

  it('omite duplicados existentes antes de consultar preview', async () => {
    const result = await processBulk('https://www.shop.cl/a?utm_source=x', {
      data: { ...data, items: [{ id: 'a', name: 'Guardado', url: 'https://shop.cl/a' } as Item] },
      preview: async () => { throw Error('No debe llamarse') },
      create: async () => { throw Error('No debe llamarse') },
      onCompare: () => {},
    })
    expect(result[0]).toMatchObject({ status: 'duplicate', name: 'Guardado' })
  })
})
