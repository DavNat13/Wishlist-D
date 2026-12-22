// src/components/ItemMarket/PriceStatsPanel.tsx
import { DEAL_LABEL, dealVerdict, hasEnoughHistory, lowLabel, medianPrice, statsOf, verdictFrom } from '../../../shared/priceVerdict'
import { dateLabel, money } from '../../lib/format'
import type { PriceInsight, PricePoint } from '../../types'
import { BuyBadge } from '../ItemCard/BuyBadge'
import './PriceStatsPanel.css'

interface Props {
  points: PricePoint[]
  current: number
  targetPrice: number
  insight?: PriceInsight | null
  normalPrice?: number | null
}

export function PriceStatsPanel({ points, current, targetPrice, insight, normalPrice }: Props) {
  const stats = statsOf(points)
  const ready = hasEnoughHistory(insight) ? insight : null
  const median = ready?.median || medianPrice(points)
  const lowest = ready?.lowest ?? (stats && stats.samples >= 4 ? stats.min : null)
  const lowTag = lowLabel(current, lowest)
  const deal = dealVerdict(current, normalPrice, median)
  const verdict = verdictFrom(stats, current, targetPrice)
  return (
    <section className="stats" aria-label="Estadísticas de precio">
      <div className="stats__head">
        <h4 className="market__sub">Estadísticas</h4>
        <div className="stats__badges">
          {lowTag ? <span className="stats__low">{lowTag}</span> : null}
          {deal !== 'unknown' ? <span className={`stats__deal stats__deal--${deal}`}>{DEAL_LABEL[deal]}</span> : null}
          <BuyBadge verdict={verdict} />
        </div>
      </div>
      {stats ? (
        <dl className="stats__grid">
          <div className="stats__item">
            <dt>Mínimo (rango)</dt>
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
          <div className="stats__item">
            <dt>Mediana (90 días)</dt>
            <dd className="mono">{median ? money(median) : 'Sin dato'}</dd>
          </div>
          <div className="stats__item">
            <dt>Mínimo histórico</dt>
            <dd className="mono">
              {lowest ? money(lowest) : 'Sin dato'}
              {ready?.lowestAt ? <small> · {dateLabel(ready.lowestAt)}</small> : null}
            </dd>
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
