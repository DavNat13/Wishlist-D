// src/components/ItemCard/CardDeal.tsx
import { TrendingDown } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
import { DEAL_LABEL, dealVerdict, hasEnoughHistory, lowLabel } from '../../../shared/priceVerdict'
import { money } from '../../lib/format'
import { lowestPrice } from '../../lib/lowestPrice'
import type { Item } from '../../types'
import './CardDeal.css'

const BETTER_BY = 0.97

export function CardDeal({ item }: { item: Item }) {
  const low = lowestPrice(item)
  const cheaper = low.fromOffer && low.price < item.price * BETTER_BY ? low : null
  const normal = low.fromOffer ? (cheaper ? low.normalPrice : null) : item.normalPrice
  const discount = normal && normal > low.price ? normal : null
  const target = item.targetPrice && !item.bought ? item.targetPrice : null
  const insight = hasEnoughHistory(item.priceInsight) ? item.priceInsight : null
  const deal = item.bought ? 'unknown' : dealVerdict(low.price, discount, insight?.median ?? null)
  const lowTag = item.bought ? '' : lowLabel(low.price, insight?.lowest)
  const ship = item.bought ? null : low.shipping
  if (!cheaper && !discount && !target && deal === 'unknown' && !lowTag && ship == null) return null
  const badge = cheaper ? priceBadge(cheaper.priceKind) : ''
  return (
    <div className="deal">
      {discount ? (
        <span className="deal__was">
          Antes <s className="mono">{money(discount * item.quantity)}</s>
        </span>
      ) : null}
      {deal !== 'unknown' || lowTag || ship != null ? (
        <div className="deal__flags">
          {deal !== 'unknown' ? <span className={`deal__flag deal__flag--${deal}`}>{DEAL_LABEL[deal]}</span> : null}
          {lowTag ? <span className="deal__low">{lowTag}</span> : null}
          {ship != null ? (
            <span className="deal__ship">
              {ship === 0 ? 'Despacho gratis' : `Despacho ${money(ship)} · Total ${money(low.total)}`}
            </span>
          ) : null}
        </div>
      ) : null}
      {target ? (
        <span className={`deal__target ${low.price <= target ? 'is-hit' : ''}`}>
          Objetivo <b className="mono">{money(target)}</b>
          {low.price <= target ? <span> · En tu objetivo</span> : null}
        </span>
      ) : null}
      {cheaper && !item.bought ? (
        <a
          className="deal__better"
          href={cheaper.url}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          title={`Ahorras ${money(low.saving)} en ${cheaper.store}`}
        >
          <TrendingDown size={13} />
          Ahorras <b className="mono">{money(low.saving)}</b> vs {item.store || 'tu tienda'}
          {badge ? (
            <span className={`deal__tag deal__tag--${cheaper.priceKind}`}>{cheaper.priceLabel || badge}</span>
          ) : null}
        </a>
      ) : null}
    </div>
  )
}
