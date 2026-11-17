// src/tests/sizes.test.ts
import { describe, expect, it } from 'vitest'
import { classifySize } from '../../server/sizes/classify'
import { SHOE_SIZES } from '../../server/sizes/shoeChart'

describe('classifySize', () => {
  it('detecta polera', () => {
    expect(classifySize('Polera running hombre')).toBe('top')
  })

  it('detecta zapatilla', () => {
    expect(classifySize('Zapatillas trail')).toBe('shoe')
  })

  it('detecta pantalon', () => {
    expect(classifySize('Pantalón jogger')).toBe('pants')
  })

  it('detecta accesorio', () => {
    expect(classifySize('Gorra running')).toBe('accessory')
  })

  it('deja sin talla la tecnologia', () => {
    expect(classifySize('Teclado mecánico')).toBe('none')
  })
})

describe('shoeChart', () => {
  it('cubre once tallas', () => {
    expect(SHOE_SIZES).toHaveLength(11)
  })

  it('convierte EU 42', () => {
    const row = SHOE_SIZES.find((size) => size.eu === 42)
    expect(row?.usM).toBe('9')
    expect(row?.uk).toBe('8')
    expect(row?.cm).toBe(27)
  })
})
