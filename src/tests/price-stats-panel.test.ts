// src/tests/price-stats-panel.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PriceStatsPanel } from '../components/ItemMarket/PriceStatsPanel'
import type { PricePoint } from '../../shared/types'

const point = (price: number, store: string, daysAgo: number): PricePoint => ({
  price, store, source: 'bot', recordedAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
})

describe('PriceStatsPanel', () => {
  it('muestra el aviso de rango vacío y aun así el veredicto si se alcanzó el objetivo', () => {
    const html = renderToStaticMarkup(h(PriceStatsPanel, { points: [], current: 25000, targetPrice: 25000 }))
    expect(html).toContain('Sin historial en este rango')
    expect(html).toContain('Buen precio')
  })

  it('muestra estadísticas y veredicto con historial suficiente', () => {
    const points = [point(12000, 'A', 40), point(14000, 'B', 30), point(13000, 'C', 20), point(12000, 'D', 5)]
    const html = renderToStaticMarkup(h(PriceStatsPanel, { points, current: 12000, targetPrice: 0 }))
    expect(html).toContain('$12.000')
    expect(html).toContain('$14.000')
    expect(html).toContain('Buen precio')
    expect(html).toContain('A')
  })
})
