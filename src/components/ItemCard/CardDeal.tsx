// src/components/ItemCard/CardDeal.tsx
import { TrendingDown } from 'lucide-react'
import { money } from '../../lib/format'
import type { Item } from '../../types'
import './CardDeal.css'

export function CardDeal({ item }: { item: Item }) {
  const best = item.bestOffer
  const cheaper = best && item.price && best.price < item.price * 0.97 ? best : null
  const discount = item.normalPrice && item.normalPrice > item.price ? item.normalPrice : null
  if (!cheaper && !discount) return null
  return (
    <div className="deal">
      {discount ? (
        <span className="deal__was">
          Antes <s className="mono">{money(discount * item.quantity)}</s>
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
        </a>
      ) : null}
    </div>
  )
}
