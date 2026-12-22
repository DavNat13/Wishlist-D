// src/components/ProductSearch/ProductSearchRow.tsx
import { ExternalLink, Store } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
import { money } from '../../lib/format'
import { shippingOf, totalOf } from '../../lib/lowestPrice'
import type { SearchOffer } from '../../types'
import { SellerTag } from '../ItemMarket/SellerTag'
import './ProductSearchRow.css'

interface Props {
  offer: SearchOffer
  best: boolean
  onPick: (offer: SearchOffer) => void
}

export function ProductSearchRow({ offer, best, onPick }: Props) {
  const badge = priceBadge(offer.priceKind)
  const shipping = shippingOf(offer.shipping)
  const total = totalOf(offer.price, shipping)
  return (
    <li className={`finder__row${best ? ' is-best' : ''}`}>
      <div className="finder__thumb" aria-hidden="true">
        {offer.image
          ? <img src={offer.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
          : <Store size={20} />}
      </div>
      <div className="finder__info">
        <div className="finder__store">
          <span>{offer.store}</span>
          {best ? <em className="finder__best">Mejor precio</em> : null}
        </div>
        <strong className="finder__name" title={offer.title}>{offer.title}</strong>
        <SellerTag offer={offer} itemName={offer.title} />
      </div>
      <div className="finder__price">
        <b className="mono">{money(total)}</b>
        {shipping != null ? (
          <small className="finder__ship">{shipping === 0 ? 'Despacho gratis' : `Incluye ${money(shipping)} despacho`}</small>
        ) : null}
        {offer.normalPrice && offer.normalPrice > offer.price
          ? <s className="mono">{money(offer.normalPrice)}</s>
          : null}
        {badge ? <span className={`offer__tag offer__tag--${offer.priceKind}`}>{offer.priceLabel || badge}</span> : null}
      </div>
      <div className="finder__actions">
        <button className="btn btn--sm btn--primary" type="button" onClick={() => onPick(offer)}>Agregar</button>
        <a className="icon-btn" href={offer.url} target="_blank" rel="noreferrer"
          aria-label={`Abrir en ${offer.store}`} title={`Abrir en ${offer.store}`}>
          <ExternalLink size={15} />
        </a>
      </div>
    </li>
  )
}
