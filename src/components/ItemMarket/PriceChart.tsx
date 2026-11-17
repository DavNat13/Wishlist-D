// src/components/ItemMarket/PriceChart.tsx
import { useMemo, useState } from 'react'
import type { PointerEvent } from 'react'
import { money } from '../../lib/format'
import type { PricePoint } from '../../types'

const W = 480
const H = 130
const PAD = { top: 12, right: 10, bottom: 20, left: 10 }

function shortDate(iso: string): string {
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short' }).format(new Date(iso))
}

export function PriceChart({ points, current }: { points: PricePoint[]; current: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const series = useMemo(() => {
    const list = points.map((point) => ({ t: new Date(point.recordedAt).getTime(), price: point.price, at: point.recordedAt }))
    const last = list[list.length - 1]
    if (last) list.push({ t: Date.now(), price: current || last.price, at: new Date().toISOString() })
    return list
  }, [points, current])

  if (series.length < 2) return <p className="market__empty">Aún no hay historial. El bot registra cada cambio de precio.</p>

  const t0 = series[0].t
  const t1 = Math.max(series[series.length - 1].t, t0 + 1)
  const prices = series.map((point) => point.price)
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const span = Math.max(high - low, high * 0.05, 1)
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (W - PAD.left - PAD.right)
  const y = (price: number) => PAD.top + (1 - (price - (low - span * 0.15)) / (span * 1.3)) * (H - PAD.top - PAD.bottom)
  const path = series.map((point, index) => {
    const px = x(point.t).toFixed(1)
    const py = y(point.price).toFixed(1)
    if (index === 0) return `M${px},${py}`
    return `H${px}V${py}`
  }).join('')
  const changes = series.slice(0, -1)
  const lowIndex = prices.indexOf(low)

  function move(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const t = t0 + ((event.clientX - box.left) / box.width * W - PAD.left) / (W - PAD.left - PAD.right) * (t1 - t0)
    let index = 0
    for (let i = 0; i < changes.length; i += 1) if (changes[i].t <= t) index = i
    setHover(index)
  }

  const active = hover === null ? null : changes[hover]
  const summary = `Precio entre ${money(low)} y ${money(high)}. Mínimo el ${shortDate(series[lowIndex].at)}.`

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart__svg"
        role="img"
        aria-label={summary}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => setHover(null)}
      >
        <line className="chart__grid" x1={PAD.left} x2={W - PAD.right} y1={y(low)} y2={y(low)} />
        <path className="chart__line" d={path} />
        {changes.map((point, index) => (
          <circle key={point.at} className="chart__dot" cx={x(point.t)} cy={y(point.price)} r={index === hover ? 5 : 3.5} />
        ))}
        {active ? <line className="chart__cross" x1={x(active.t)} x2={x(active.t)} y1={PAD.top} y2={H - PAD.bottom} /> : null}
        <text className="chart__axis" x={PAD.left} y={H - 4}>{shortDate(series[0].at)}</text>
        <text className="chart__axis" x={W - PAD.right} y={H - 4} textAnchor="end">Hoy</text>
      </svg>
      <figcaption className="chart__caption">
        {active ? (
          <><b className="mono">{money(active.price)}</b> desde el {shortDate(active.at)}</>
        ) : (
          <>Mínimo <b className="mono">{money(low)}</b> · Máximo <b className="mono">{money(high)}</b></>
        )}
      </figcaption>
    </figure>
  )
}
