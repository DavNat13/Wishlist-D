// src/tests/verdict.test.ts
import { describe, expect, it } from 'vitest'
import { pointsInRange, statsOf, verdictFrom, VERDICT_LABEL } from '../../shared/priceVerdict'
import type { PricePoint } from '../../shared/types'

const now = Date.parse('2026-12-17T12:00:00Z')
const day = 86_400_000
const point = (price: number, daysAgo: number, store = 'Tienda'): PricePoint => ({
  price, store, source: 'bot', recordedAt: new Date(now - daysAgo * day).toISOString(),
})

describe('statsOf', () => {
  it('devuelve null sin puntos', () => {
    expect(statsOf([])).toBeNull()
  })

  it('calcula mínimo, máximo, promedio, muestras y tienda del mínimo', () => {
    const stats = statsOf([
      point(12000, 20, 'A'), point(10000, 15, 'B'), point(14000, 10, 'C'),
      point(11000, 5, 'D'), point(13000, 1, 'E'),
    ])
    expect(stats).toEqual({ min: 10000, max: 14000, avg: 12000, samples: 5, minStore: 'B' })
  })
})

describe('pointsInRange', () => {
  it('filtra por días usando una fecha fija', () => {
    const points = [point(10000, 40), point(11000, 20), point(12000, 5)]
    expect(pointsInRange(points, 30, now).map((entry) => entry.price)).toEqual([11000, 12000])
    expect(pointsInRange(points, 365, now)).toHaveLength(3)
  })
})

describe('verdictFrom', () => {
  const stats = { min: 10000, max: 14000, avg: 12000, samples: 5, minStore: 'Tienda' }

  it('sin historial suficiente devuelve unknown', () => {
    expect(verdictFrom(null, 12000)).toBe('unknown')
    expect(verdictFrom({ ...stats, samples: 3 }, 12000)).toBe('unknown')
  })

  it('objetivo alcanzado es good aunque no haya historial', () => {
    expect(verdictFrom(null, 25000, 25000)).toBe('good')
  })

  it('a 2 % del mínimo o 10 % bajo el promedio es good', () => {
    expect(verdictFrom({ ...stats, min: 10000, avg: 11000 }, 10200)).toBe('good')
    expect(verdictFrom({ ...stats, min: 5000, avg: 10000 }, 9000)).toBe('good')
  })

  it('6 % sobre el promedio es wait y el promedio exacto es fair', () => {
    expect(verdictFrom({ ...stats, min: 5000, avg: 10000 }, 10600)).toBe('wait')
    expect(verdictFrom({ ...stats, min: 5000, avg: 10000 }, 10000)).toBe('fair')
  })

  it('expone las etiquetas de cada veredicto', () => {
    expect(VERDICT_LABEL).toEqual({
      good: 'Buen precio', fair: 'Precio habitual', wait: 'Mejor esperar', unknown: '',
    })
  })
})
