// src/tests/bought-dialog.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BoughtDialog, parsePaid } from '../components/BoughtDialog/BoughtDialog'
import type { Item } from '../../shared/types'

const noop = () => {}
const item = (partial: Partial<Item> = {}): Item => ({
  id: 'item', name: 'Producto', price: 30000, quantity: 1, url: '',
  image: '', store: '', categoryId: 'otros', favorite: false, bought: false,
  boughtAt: null, targetDate: null, notes: '', sizeSystem: 'none', size: '',
  productType: 'other', specs: [], tracking: false, checkedAt: null, checkError: '',
  createdAt: '2026-12-17T12:00:00Z', updatedAt: '2026-12-17T12:00:00Z',
  targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown',
  priceLabel: '', checkWarning: '', priceStats: null, ...partial,
})

describe('parsePaid', () => {
  it('acepta enteros entre 0 y 999.999.999', () => {
    expect(parsePaid('0')).toBe(0)
    expect(parsePaid('25000')).toBe(25000)
    expect(parsePaid('999999999')).toBe(999999999)
  })

  it('rechaza vacío, negativos, decimales, texto y fuera de rango', () => {
    for (const value of ['', '  ', '-1', '12.5', 'abc', '1000000000']) {
      expect(parsePaid(value)).toBeNull()
    }
  })
})

describe('BoughtDialog', () => {
  it('abre como diálogo accesible con el precio actual por defecto', () => {
    const html = renderToStaticMarkup(h(BoughtDialog, {
      item: item({ targetPrice: 25000 }), onCancel: noop, onConfirm: async () => undefined,
    }))
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('Precio pagado (CLP)')
    expect(html).toContain('value="30000"')
    expect(html).toContain('Ahorras')
    expect(html).toContain('Frente a tu objetivo: te pasas por $5.000')
    expect(html).toContain('Cancelar')
    expect(html).toContain('Confirmar compra')
  })

  it('no muestra comparación con objetivo si no existe', () => {
    const html = renderToStaticMarkup(h(BoughtDialog, {
      item: item({ targetPrice: null }), onCancel: noop, onConfirm: async () => undefined,
    }))
    expect(html).not.toContain('Frente a tu objetivo')
  })
})
