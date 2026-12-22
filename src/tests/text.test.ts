// src/tests/text.test.ts
import { describe, expect, it } from 'vitest'
import { decodeEntities, normalize } from '../../shared/text'

describe('texto compartido', () => {
  it('decodifica entidades simples y doblemente escapadas', () => {
    expect(decodeEntities('Zapatilla Ni&ntilde;a &amp; Se&ntilde;ora')).toBe('Zapatilla Niña & Señora')
    expect(decodeEntities('Zapatilla Ni&amp;ntilde;a')).toBe('Zapatilla Niña')
    expect(decodeEntities('Zapatilla Ni&amp;amp;ntilde;a')).toBe('Zapatilla Niña')
    expect(decodeEntities('&#161;Oferta! &#x26; m&aacute;s')).toBe('¡Oferta! & más')
    expect(decodeEntities('Sin entidades &desconocida;')).toBe('Sin entidades &desconocida;')
  })

  it('normaliza tildes y espacios', () => {
    expect(normalize('  Audífonos   Inalámbricos ')).toBe('audifonos inalambricos')
  })
})
