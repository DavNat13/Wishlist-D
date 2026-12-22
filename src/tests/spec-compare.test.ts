// src/tests/spec-compare.test.ts
import { describe, expect, it } from 'vitest'
import { compareSpecs, similarItems } from '../lib/specs'
import type { Item, ProductType, Spec } from '../../shared/types'

function item(id: string, productType: ProductType, specs: Spec[]): Item {
  return {
    id, name: id, price: 1000, quantity: 1, url: `https://${id}.cl`, image: '', store: 'Tienda',
    categoryId: 'otros', favorite: false, bought: false, boughtAt: null, targetPrice: null,
    paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '', checkWarning: '',
    priceStats: null, targetDate: null, notes: '', sizeSystem: 'none', size: '', productType, specs,
    tracking: false, checkedAt: null, checkError: '', createdAt: '', updatedAt: '',
  }
}

describe('comparador de fichas técnicas', () => {
  it('une etiquetas, marca diferencias y omite etiquetas sin valor', () => {
    const rows = compareSpecs(
      [{ label: 'Memoria', value: '8 GB' }, { label: 'Batería', value: '5000 mAh' }, { label: 'Vacío', value: '' }],
      [{ label: 'Memoria', value: '12 GB' }, { label: 'Pantalla', value: '6.5"' }],
    )
    expect(rows).toEqual([
      { label: 'Memoria', a: '8 GB', b: '12 GB', differs: true },
      { label: 'Batería', a: '5000 mAh', b: '', differs: true },
      { label: 'Pantalla', a: '', b: '6.5"', differs: true },
    ])
    expect(compareSpecs([{ label: 'Color', value: 'Negro' }], [{ label: 'Color', value: 'Negro' }])[0].differs).toBe(false)
  })

  it('solo propone artículos del mismo tipo y nunca compara un celular con un notebook', () => {
    const phone = item('s25', 'phone', [{ label: 'RAM', value: '12 GB' }, { label: 'Pantalla', value: '6.9"' }])
    const otherPhone = item('otro', 'phone', [{ label: 'RAM', value: '8 GB' }])
    const laptop = item('notebook', 'laptop', [{ label: 'RAM', value: '16 GB' }, { label: 'Pantalla', value: '15,6"' }])
    const tablet = item('tablet', 'tablet', [{ label: 'RAM', value: '8 GB' }])
    expect(similarItems(phone, [phone, otherPhone, laptop, tablet]).map((entry) => entry.id)).toEqual(['otro'])
    expect(similarItems(phone, [phone, laptop, tablet])).toEqual([])
  })

  it('ordena por etiquetas compartidas y para "otro" exige al menos una en común', () => {
    const base = item('base', 'other', [{ label: 'Material', value: 'Algodón' }])
    const related = item('relacionado', 'other', [{ label: 'Material', value: 'Lino' }, { label: 'Color', value: 'Azul' }])
    const unrelated = item('sin-relacion', 'other', [{ label: 'Voltaje', value: '220V' }])
    const phone = item('celular', 'phone', [{ label: 'Marca', value: 'A' }, { label: 'RAM', value: '12 GB' }])
    const few = item('a-pocas', 'phone', [{ label: 'Marca', value: 'B' }])
    const many = item('z-muchas', 'phone', [{ label: 'Marca', value: 'C' }, { label: 'RAM', value: '8 GB' }])
    expect(similarItems(base, [base, related, unrelated]).map((entry) => entry.id)).toEqual(['relacionado'])
    expect(similarItems(phone, [phone, few, many]).map((entry) => entry.id)).toEqual(['z-muchas', 'a-pocas'])
  })
})
