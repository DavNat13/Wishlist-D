// src/components/ItemCard/CardDeal.tsx
import { TrendingDown } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
import { money } from '../../lib/format'
import type { Item } from '../../types'
import './CardDeal.css'

export function CardDeal({ item }: { item: Item }) {
  const best = item.bestOffer
  const cheaper = best && item.price && best.price < item.price * 0.97 ? best : null
  const discount = item.normalPrice && item.normalPrice > item.price ? item.normalPrice : null
  const target = item.targetPrice && !item.bought ? item.targetPrice : null
  if (!cheaper && !discount && !target) return null
  return (
    <div className="deal">
      {discount ? (
        <span className="deal__was">
          Antes <s className="mono">{money(discount * item.quantity)}</s>
        </span>
      ) : null}
      {target ? (
        <span className={`deal__target ${item.price <= target ? 'is-hit' : ''}`}>
          Objetivo <b className="mono">{money(target)}</b>
          {item.price <= target ? <span> · En tu objetivo</span> : null}
        </span>
      ) : null}
      {cheaper && !item.bought ? (
        <a
          className="deal__better"
          href={cheaper.url}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          title={`Ahorras ${money(item.price - cheaper.price)}`}
        >
          <TrendingDown size={13} />
          Más barato en {cheaper.store}: <b className="mono">{money(cheaper.price)}</b>
          {priceBadge(cheaper.priceKind) ? (
            <span className={`deal__tag deal__tag--${cheaper.priceKind}`}>{cheaper.priceLabel || priceBadge(cheaper.priceKind)}</span>
          ) : null}
        </a>
      ) : null}
    </div>
  )
}
