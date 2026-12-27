// src/components/ItemMarket/OfferList.tsx
import { useState } from 'react'
import { ExternalLink, Trophy } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
import { money } from '../../lib/format'
import { shippingOf, totalOf } from '../../lib/lowestPrice'
import type { OfferView } from '../../types'
import { SellerTag } from './SellerTag'

interface Props {
  offers: OfferView[]
  price: number
  ownUrl: string
  itemName: string
  ownShipping?: number | null
  limit?: number
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www\d?|simple)\./, '')
  } catch {
    return ''
  }
}

export function OfferList({ offers, price, ownUrl, itemName, ownShipping, limit = 8 }: Props) {
  const [all, setAll] = useState(false)
  if (!offers.length) {
    return <p className="market__empty">Sin ofertas en otras tiendas todavía.</p>
  }
  const mine = host(ownUrl)
  const ownTotal = totalOf(price, ownShipping)
  const visible = all ? offers : offers.slice(0, limit)
  return (
    <>
    <ul className="offers">
      {visible.map((offer, index) => {
        const own = host(offer.url) === mine
        const ship = shippingOf(offer.shipping)
        const total = totalOf(offer.price, ship)
        const diff = ownTotal ? total - ownTotal : 0
        return (
          <li className={`offers__row ${index === 0 ? 'is-best' : ''} ${own ? 'is-own' : ''}`} key={offer.url}>
            <div className="offers__store">
              {index === 0 ? <Trophy size={14} aria-label="Mejor precio" /> : null}
              <span>{offer.store}{own ? ' · tu tienda' : ''}</span>
              <small title={offer.title}>{offer.title}</small>
              <SellerTag offer={offer} itemName={itemName} />
            </div>
            <div className="offers__price">
              <b className="mono">{money(total)}</b>
              {ship != null ? (
                <small className="offers__ship">
                  {ship === 0 ? 'Despacho gratis' : `Incluye ${money(ship)} despacho`}
                </small>
              ) : null}
              {priceBadge(offer.priceKind) ? (
                <span className={`offer__tag offer__tag--${offer.priceKind}`}>{offer.priceLabel || priceBadge(offer.priceKind)}</span>
              ) : null}
              {offer.normalPrice && offer.normalPrice > offer.price ? <s className="mono">{money(offer.normalPrice)}</s> : null}
              {offer.previousPrice && offer.previousPrice > offer.price ? (
                <small className="offers__move">Bajó desde {money(offer.previousPrice)}</small>
              ) : null}
              {offer.minPrice90 && offer.minPrice90 > 0 ? (
                <small className="offers__move">
                  {offer.price <= offer.minPrice90 ? 'Mínimo en 90 días' : `Mín. 90d ${money(offer.minPrice90)}`}
                </small>
              ) : null}
              {!own && ownTotal && diff !== 0 ? (
                <span className={`offers__diff ${diff < 0 ? 'is-cheaper' : ''}`}>
                  {diff < 0 ? '−' : '+'}{money(Math.abs(diff))}
                </span>
              ) : null}
            </div>
            <a className="icon-btn offers__go" href={offer.url} target="_blank" rel="noreferrer" aria-label={`Abrir en ${offer.store}`}>
              <ExternalLink size={15} />
            </a>
          </li>
        )
      })}
    </ul>
    {offers.length > limit ? (
      <button className="btn btn--sm offers__more" type="button" onClick={() => setAll(!all)}>
        {all ? 'Ver menos' : `Ver todas las tiendas (${offers.length})`}
      </button>
    ) : null}
    </>
  )
}
