// src/components/ItemMarket/PriceStatsPanel.tsx
import { statsOf, verdictFrom } from '../../../shared/priceVerdict'
import { money } from '../../lib/format'
import type { PricePoint } from '../../types'
import { BuyBadge } from '../ItemCard/BuyBadge'
import './PriceStatsPanel.css'

interface Props {
  points: PricePoint[]
  current: number
  targetPrice: number
}

export function PriceStatsPanel({ points, current, targetPrice }: Props) {
  const stats = statsOf(points)
  const verdict = verdictFrom(stats, current, targetPrice)
  return (
    <section className="stats" aria-label="Estadísticas de precio">
      <div className="stats__head">
        <h4 className="market__sub">Estadísticas</h4>
        <BuyBadge verdict={verdict} />
      </div>
      {stats ? (
        <dl className="stats__grid">
          <div className="stats__item">
            <dt>Mínimo</dt>
            <dd className="mono">{money(stats.min)}</dd>
          </div>
          <div className="stats__item">
            <dt>Máximo</dt>
            <dd className="mono">{money(stats.max)}</dd>
          </div>
          <div className="stats__item">
            <dt>Promedio</dt>
            <dd className="mono">{money(stats.avg)}</dd>
          </div>
          <div className="stats__item">
            <dt>Muestras</dt>
            <dd className="mono">{stats.samples}</dd>
          </div>
          <div className="stats__item stats__item--wide">
            <dt>Tienda más barata</dt>
            <dd>{stats.minStore || 'Sin dato'}</dd>
          </div>
        </dl>
      ) : (
        <p className="market__empty">Sin historial en este rango</p>
      )}
    </section>
  )
}
