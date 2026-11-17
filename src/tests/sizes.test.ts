// src/tests/sizes.test.ts
import { describe, expect, it } from 'vitest'
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct'
import { categoryCandidates } from '../../shared/categories'
import { SHOE_ROWS } from '../../shared/sizes'
import { shoeDetail, sizeOptions } from '../lib/sizes'

function system(name: string) {
  return sizeSystemFor(classifyProduct(name), name)
}

describe('classifyProduct + sizeSystemFor', () => {
  it.each([
    ['Polera running hombre', 'clothing', 'top'],
    ['Zapatillas trail', 'shoes', 'shoe'],
    ['Pantalón jogger', 'clothing', 'pants'],
    ['Gorra running', 'accessory', 'accessory'],
    ['Celular Samsung Galaxy S25 Ultra 256gb', 'phone', 'none'],
    ['Notebook Gamer Victus 15', 'laptop', 'none'],
    ['Teclado mecánico', 'other', 'none'],
  ])('%s → %s / %s', (name, type, size) => {
    expect(classifyProduct(name)).toBe(type)
    expect(system(name)).toBe(size)
  })
})

describe('categoryCandidates', () => {
  it('sugiere Deporte para ropa deportiva', () => {
    expect(categoryCandidates('clothing', 'Polera running')[0]).toBe('Deporte')
    expect(categoryCandidates('phone', 'Celular running')[0]).toBe('Tecnología')
  })
})

describe('tallas de zapatilla', () => {
  it('cubre once tallas', () => {
    expect(SHOE_ROWS).toHaveLength(11)
    expect(sizeOptions('shoe')).toHaveLength(11)
  })

  it('convierte EU 42', () => {
    expect(shoeDetail('42')).toBe('US M 9 · US W 10.5 · UK 8 · 27 cm · CL 42')
  })
})
