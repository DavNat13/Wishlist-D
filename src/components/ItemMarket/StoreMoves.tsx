// src/components/ItemMarket/StoreMoves.tsx
import { ArrowDown } from 'lucide-react'
import { money } from '../../lib/format'
import type { OfferView } from '../../types'

export function StoreMoves({ offers }: { offers: OfferView[] }) {
  const movers = offers
    .filter((offer) => offer.previousPrice != null && offer.previousPrice > offer.price)
    .sort((a, b) => (b.previousPrice! - b.price) - (a.previousPrice! - a.price))
  if (!movers.length) return null
  return (
    <section className="moves" aria-label="Tiendas que bajaron de precio">
      <h4 className="market__sub">Quién bajó</h4>
      <ul className="moves__list">
        {movers.slice(0, 6).map((offer) => {
          const drop = offer.previousPrice! - offer.price
          const percent = Math.round((drop / offer.previousPrice!) * 100)
          return (
            <li className="moves__row" key={offer.url}>
              <span className="moves__store">
                <ArrowDown size={13} /> {offer.store}
              </span>
              <span className="moves__prices mono">
                <s>{money(offer.previousPrice!)}</s> {money(offer.price)}
              </span>
              <span className="moves__drop">−{percent}%</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
