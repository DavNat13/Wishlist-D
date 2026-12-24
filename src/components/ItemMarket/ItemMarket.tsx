// src/components/ItemMarket/ItemMarket.tsx
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { getHistory, getOffers, refreshItem } from '../../lib/api'
import { pointsInRange } from '../../../shared/priceVerdict'
import { useToast } from '../../hooks/useToast'
import type { Item, OfferView, PricePoint, State } from '../../types'
import { OfferList } from './OfferList'
import { PriceChart } from './PriceChart'
import { PriceStatsPanel } from './PriceStatsPanel'
import { StoreMoves } from './StoreMoves'
import './ItemMarket.css'
import './ItemMarket.moves.css'
import './ItemMarket.mobile.css'

const RANGES = [30, 90, 365]

interface Props {
  item: Item
  onState: (state: State) => void
}

function ago(iso: string | null): string {
  if (!iso) return 'nunca'
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return 'recién'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `hace ${hours} h` : `hace ${Math.round(hours / 24)} días`
}

export function ItemMarket({ item, onState }: Props) {
  const toast = useToast()
  const [history, setHistory] = useState<PricePoint[]>([])
  const [offers, setOffers] = useState<OfferView[]>([])
  const [busy, setBusy] = useState(false)
  const [range, setRange] = useState(90)

  const load = useCallback(async () => {
    const [nextHistory, nextOffers] = await Promise.all([getHistory(item.id), getOffers(item.id)])
    setHistory(nextHistory)
    setOffers(nextOffers)
  }, [item.id])

  useEffect(() => {
    load().catch(() => undefined)
  }, [load])

  const points = pointsInRange(history, range)

  async function refresh() {
    setBusy(true)
    try {
      const { summary, state } = await refreshItem(item.id)
      onState(state)
      await load()
      const message = summary.failed
        ? 'No pude leer la tienda esta vez'
        : summary.warnings
          ? 'Revisión parcial: se conservó el último precio conocido'
          : summary.changed ? 'Precio actualizado' : 'Sin cambios de precio'
      toast.push(message, summary.failed ? 'error' : 'success')
    } catch {
      toast.push('No se pudo actualizar ahora', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="detail__section market">
      <div className="market__head">
        <h3 className="detail__label">Precio y comparación</h3>
        <button className="btn btn--sm" onClick={() => void refresh()} disabled={busy}>
          <RefreshCw size={14} className={busy ? 'spin' : ''} />
          {busy ? 'Buscando…' : 'Actualizar'}
        </button>
      </div>
      <p className="market__status">
        {item.tracking ? `Seguimiento activo · revisado ${ago(item.checkedAt)}` : 'Seguimiento pausado'}
        {item.available === false ? ' · sin stock' : ''}
      </p>
      {item.checkError ? (
        <p className="market__warn"><AlertTriangle size={14} /> La última revisión falló: {item.checkError}</p>
      ) : null}
      {item.checkWarning ? (
        <p className="market__warn"><AlertTriangle size={14} /> Revisión parcial: {item.checkWarning}</p>
      ) : null}
      <div className="market__ranges" role="group" aria-label="Rango del historial">
        {RANGES.map((days) => (
          <button
            key={days}
            type="button"
            className={`btn btn--sm ${range === days ? 'is-active' : ''}`}
            aria-pressed={range === days}
            onClick={() => setRange(days)}
          >
            {days} días
          </button>
        ))}
      </div>
      <PriceChart points={points} current={item.price} />
      <PriceStatsPanel
        points={points}
        current={item.price}
        targetPrice={item.targetPrice ?? 0}
        insight={item.priceInsight}
        normalPrice={item.normalPrice ?? null}
      />
      <StoreMoves offers={offers} />
      <h4 className="market__sub">Otras tiendas</h4>
      <OfferList offers={offers} price={item.price} ownUrl={item.url} itemName={item.name} ownShipping={item.shipping} />
    </section>
  )
}
