// src/tests/category.test.ts
import { describe, expect, it } from 'vitest'
import { categoryColor, categoryCandidates, inferredType, suggestedCategoryId } from '../../shared/categories'
import { classifyProduct } from '../../shared/classifyProduct'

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

  it('reconoce perfumes, libros y juguetes por nombre', () => {
    expect(classifyProduct('Perfume Hombre Eros EDP 100ml Versace')).toBe('accessory')
    expect(categoryCandidates('other', 'Libro Cien Años de Soledad')).toEqual(['Libros'])
    expect(categoryCandidates('other', 'Juguete Lego City')).toEqual(['Juguetes'])
    expect(suggestedCategoryId(categories, 'other', 'Libro Cien Años de Soledad', '')).toBeNull()
    const extended = [...categories, { id: 'libros', name: 'Libros' }, { id: 'perfumes', name: 'Perfumes' }]
    expect(suggestedCategoryId(extended, 'other', 'Libro Cien Años de Soledad', '')).toBe('libros')
    expect(suggestedCategoryId(extended, 'accessory', 'Perfume Eros 100ml', '')).toBe('perfumes')
    expect(categoryColor('Libros')).toMatch(/^#[0-9A-F]{6}$/i)
  })
})
