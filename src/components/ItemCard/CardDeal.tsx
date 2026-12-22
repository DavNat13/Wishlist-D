// src/components/ItemCard/CardDeal.tsx
import { TrendingDown } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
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
  if (!cheaper && !discount && !target) return null
  const badge = cheaper ? priceBadge(cheaper.priceKind) : ''
  return (
    <div className="deal">
      {discount ? (
        <span className="deal__was">
          Antes <s className="mono">{money(discount * item.quantity)}</s>
        </span>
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
