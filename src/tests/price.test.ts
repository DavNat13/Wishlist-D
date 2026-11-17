// src/tests/price.test.ts
import { describe, expect, it } from 'vitest'
import { parsePrice } from '../../server/extractor/heuristics'

describe('parsePrice', () => {
  it('lee miles con punto', () => {
    expect(parsePrice('$12.990')).toBe(12990)
  })

  it('lee miles con coma', () => {
    expect(parsePrice('12,990')).toBe(12990)
  })

  it('lee formato europeo', () => {
    expect(parsePrice('1.299,00')).toBe(1299)
  })

  it('lee decimales', () => {
    expect(parsePrice('12.99')).toBe(13)
  })

  it('ignora textos sin numero', () => {
    expect(parsePrice('consultar')).toBeNull()
  })
})
