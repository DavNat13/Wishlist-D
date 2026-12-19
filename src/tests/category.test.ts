// src/tests/category.test.ts
import { describe, expect, it } from 'vitest'
import { inferredType, suggestedCategoryId } from '../../shared/categories'

describe('categoría sugerida', () => {
  const categories = [
    { id: 'calzado', name: 'Calzado' },
    { id: 'otros', name: 'Otros' },
  ]

  it('infiere el tipo cuando viene como other y respeta el tipo dado', () => {
    expect(inferredType('other', 'Zapatillas running Jogflow 100', '')).toBe('shoes')
    expect(inferredType('phone', 'Zapatillas', '')).toBe('phone')
    expect(inferredType('other', 'Producto sin pistas', '')).toBe('other')
  })

  it('sugiere la categoría según el tipo inferido y nombre', () => {
    expect(suggestedCategoryId(categories, 'other', 'Zapatillas running', '')).toBe('calzado')
    expect(suggestedCategoryId(categories, 'shoes', 'Running', '')).toBe('calzado')
  })

  it('devuelve null cuando ninguna categoría coincide', () => {
    expect(suggestedCategoryId(categories, 'phone', 'Smartphone', '')).toBeNull()
  })
})
