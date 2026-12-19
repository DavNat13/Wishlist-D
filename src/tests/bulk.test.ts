// src/tests/bulk.test.ts
import { describe, expect, it } from 'vitest'
import { parseUrlList } from '../lib/bulk'

describe('parseUrlList', () => {
  it('ignora líneas vacías y rechaza esquemas inválidos', () => {
    const parsed = parseUrlList('\n https://tienda.cl/a \n\n ftp://x \n https://tienda.cl/b \n')
    expect(parsed.urls).toEqual(['https://tienda.cl/a', 'https://tienda.cl/b'])
    expect(parsed.invalid).toBe(1)
    expect(parsed.overLimit).toBe(0)
  })

  it('deduplica URLs equivalentes', () => {
    const parsed = parseUrlList('https://www.tienda.cl/p/1?utm_source=x\nhttps://tienda.cl/p/1/\n')
    expect(parsed.urls).toEqual(['https://www.tienda.cl/p/1?utm_source=x'])
    expect(parsed.invalid).toBe(0)
  })

  it('limita a 20 links y reporta los que sobran', () => {
    const text = Array.from({ length: 25 }, (_, index) => `https://tienda.cl/p/${index + 1}`).join('\n')
    const parsed = parseUrlList(text)
    expect(parsed.urls).toHaveLength(20)
    expect(parsed.overLimit).toBe(5)
    expect(parsed.invalid).toBe(0)
  })

  it('conserva resultados por línea y rechaza URLs demasiado largas sin cortarlas', () => {
    const parsed = parseUrlList(`https://tienda.cl/a\nhttps://www.tienda.cl/a/\nftp://x\nhttps://tienda.cl/${'a'.repeat(600)}`)
    expect(parsed.lines.map((line) => line.status)).toEqual(['pending', 'duplicate', 'error', 'error'])
    expect(parsed.lines.map((line) => line.line)).toEqual([1, 2, 3, 4])
    expect(parsed.invalid).toBe(2)
  })
})
