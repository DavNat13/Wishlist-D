// src/tests/verdict.test.ts
import { describe, expect, it } from 'vitest'
import { DEAL_LABEL, dealVerdict, lowLabel, medianPrice, pointsInRange, statsOf, verdictFrom, VERDICT_LABEL } from '../../shared/priceVerdict'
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

describe('mediana histórica y descuentos', () => {
  it('calcula la mediana con cantidad par e impar de precios', () => {
    expect(medianPrice([])).toBeNull()
    expect(medianPrice([point(12000, 3), point(10000, 2), point(14000, 1)])).toBe(12000)
    expect(medianPrice([point(12000, 4), point(10000, 3), point(15000, 2), point(11000, 1)])).toBe(11500)
  })

  it('marca descuento real si el precio actual está bajo la mediana', () => {
    expect(dealVerdict(9000, 12000, 10000)).toBe('real')
    expect(dealVerdict(9200, 13000, 10000)).toBe('real')
    expect(DEAL_LABEL.real).toBe('Descuento real')
  })

  it('marca descuento inflado si el precio normal supera la mediana y el actual no baja', () => {
    expect(dealVerdict(10000, 16000, 10000)).toBe('inflated')
    expect(dealVerdict(9600, 13000, 10000)).toBe('inflated')
    expect(DEAL_LABEL.inflated).toBe('Descuento inflado')
  })

  it('no opina sin precio normal, sin mediana o si el normal no supera al actual', () => {
    expect(dealVerdict(9000, null, 10000)).toBe('unknown')
    expect(dealVerdict(9000, 12000, null)).toBe('unknown')
    expect(dealVerdict(12000, 12000, 10000)).toBe('unknown')
    expect(dealVerdict(10000, 11400, 10000)).toBe('unknown')
  })
})

describe('mínimo histórico', () => {
  it('distingue mínimo histórico, cerca del mínimo y lejos', () => {
    expect(lowLabel(10000, 10000)).toBe('Mínimo histórico')
    expect(lowLabel(10400, 10000)).toBe('Cerca del mínimo')
    expect(lowLabel(10501, 10000)).toBe('')
    expect(lowLabel(10000, null)).toBe('')
  })
})
