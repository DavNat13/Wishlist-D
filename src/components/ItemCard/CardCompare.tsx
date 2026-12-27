// src/components/ItemCard/CardCompare.tsx
import { useEffect, useState } from 'react'
import { ArrowLeftRight, ChevronDown, ExternalLink, LoaderCircle, TrendingDown } from 'lucide-react'
import { getOffers, searchProducts } from '../../lib/api'
import { pickAlternatives } from '../../lib/alternatives'
import type { AlternativeOffer } from '../../lib/alternatives'
import { money } from '../../lib/format'
import { totalOf } from '../../lib/lowestPrice'
import type { Item, OfferView } from '../../types'
import { OfferList } from '../ItemMarket/OfferList'
import { StoreMoves } from '../ItemMarket/StoreMoves'
import '../ItemMarket/ItemMarket.css'
import '../ItemMarket/ItemMarket.moves.css'
import './CardCompare.css'
import './CardCompare.mobile.css'

export function CardCompare({ item }: { item: Item }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [offers, setOffers] = useState<OfferView[]>([])
  const [alts, setAlts] = useState<AlternativeOffer[]>([])
  const [busyOffers, setBusyOffers] = useState(false)
  const [busyAlts, setBusyAlts] = useState(false)
  const ownTotal = totalOf(item.price, item.shipping)

  useEffect(() => {
    if (!open || loaded || item.bought) return
    setLoaded(true)
    setBusyOffers(true)
    getOffers(item.id)
      .then(setOffers)
      .catch(() => setOffers([]))
      .finally(() => setBusyOffers(false))
    if (item.name.trim().length < 4) return
    setBusyAlts(true)
    searchProducts({
      name: item.name,
      productType: item.productType,
      exact: true,
      url: item.url,
      store: item.store,
      specs: item.specs,
    })
      .then((result) => setAlts(pickAlternatives(result.offers, item.url, ownTotal)))
      .catch(() => setAlts([]))
      .finally(() => setBusyAlts(false))
  }, [open, loaded, item, ownTotal])

  if (item.bought) return null
  const busy = busyOffers || busyAlts
  const empty = loaded && !busy && !offers.length && !alts.length

  return (
    <div className="card__compare">
      <button
        type="button"
        className={`card__compare-btn ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-controls={`compare-${item.id}`}
        onClick={(event) => {
          event.stopPropagation()
          setOpen(!open)
        }}
      >
        <span><ArrowLeftRight size={14} /> Comparar tiendas</span>
        <ChevronDown size={14} />
      </button>
      {open ? (
        <div
          className="card__compare-panel"
          id={`compare-${item.id}`}
          onClick={(event) => event.stopPropagation()}
        >
          {busy ? (
            <p className="card__compare-status">
              <LoaderCircle size={13} className="spin" /> Buscando en otras tiendas…
            </p>
          ) : null}
          {offers.length ? (
            <div className="card__compare-block">
              <StoreMoves offers={offers} />
              <h4 className="card__compare-title">Otras tiendas</h4>
              <OfferList offers={offers} price={item.price} ownUrl={item.url} itemName={item.name} ownShipping={item.shipping} limit={4} />
            </div>
          ) : null}
          {alts.length ? (
            <div className="card__compare-block">
              <h4 className="card__compare-title"><TrendingDown size={13} /> Mismo producto más barato</h4>
              <ul className="card__alts">
                {alts.map((offer) => (
                  <li className="card__alt" key={offer.url}>
                    <div className="card__alt-info">
                      <b>{offer.store}</b>
                      <small title={offer.title}>{offer.title}</small>
                    </div>
                    <b className="mono">{money(offer.total)}</b>
                    <a className="mini" href={offer.url} target="_blank" rel="noreferrer" aria-label={`Abrir en ${offer.store}`}>
                      <ExternalLink size={13} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {empty ? <p className="card__compare-empty">No encontramos este producto en otras tiendas.</p> : null}
        </div>
      ) : null}
    </div>
  )
}
