// src/tests/spec-compare.test.ts
import { describe, expect, it } from 'vitest'
import { compareSpecs } from '../lib/specs'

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
})
