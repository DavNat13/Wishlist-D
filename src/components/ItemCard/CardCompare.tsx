// src/components/ItemCard/CardCompare.tsx
import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, ExternalLink, LoaderCircle, TrendingDown } from 'lucide-react'
import { comparePreview, getOffers, searchProducts } from '../../lib/api'
import { pickAlternatives } from '../../lib/alternatives'
import type { AlternativeOffer } from '../../lib/alternatives'
import { money } from '../../lib/format'
import { totalOf } from '../../lib/lowestPrice'
import { mergeOffers } from '../../lib/storeOffers'
import type { Item, OfferView } from '../../types'
import { OfferList } from '../ItemMarket/OfferList'
import { StoreMoves } from '../ItemMarket/StoreMoves'
import '../ItemMarket/ItemMarket.css'
import '../ItemMarket/ItemMarket.moves.css'
import './CardCompare.css'
import './CardCompare.mobile.css'

export function CardCompare({ item }: { item: Item }) {
  const [offers, setOffers] = useState<OfferView[]>([])
  const [alts, setAlts] = useState<AlternativeOffer[]>([])
  const [busyOffers, setBusyOffers] = useState(true)
  const [busyAlts, setBusyAlts] = useState(false)
  const [searched, setSearched] = useState(false)
  const requested = useRef('')
  const ticket = useRef(0)
  const ownTotal = totalOf(item.price, item.shipping)
  const loadKey = `${item.id}|${item.checkedAt ?? ''}|${item.marketRef ?? ''}|${item.bestOffer?.url ?? ''}|${item.bestOffer?.price ?? ''}`

  useEffect(() => {
    if (loadKey === requested.current) return
    requested.current = loadKey
    const current = ++ticket.current
    const named = item.name.trim().length >= 4
    setSearched(false)
    setBusyOffers(true)
    const hints = { name: item.name, productType: item.productType, url: item.url, store: item.store, specs: item.specs }
    const found = named
      ? comparePreview({ ...hints, marketRef: item.marketRef }).then((result) => result.offers).catch(() => [])
      : Promise.resolve([])
    Promise.all([getOffers(item.id).catch(() => []), found])
      .then(([stored, preview]) => {
        if (current === ticket.current) setOffers(mergeOffers(stored, preview))
      })
      .finally(() => {
        if (current !== ticket.current) return
        setBusyOffers(false)
        setSearched(true)
      })
    if (!named) {
      setBusyAlts(false)
      setAlts([])
      return
    }
    setBusyAlts(true)
    searchProducts({ ...hints, exact: true })
      .then((result) => {
        if (current === ticket.current) setAlts(pickAlternatives(result.offers, item.url, ownTotal))
      })
      .catch(() => {
        if (current === ticket.current) setAlts([])
      })
      .finally(() => {
        if (current === ticket.current) setBusyAlts(false)
      })
  }, [item, ownTotal, loadKey])

  const busy = busyOffers || busyAlts
  const empty = searched && !busy && !offers.length && !alts.length
  return (
    <div className="detail__section card__compare" id={`compare-${item.id}`}>
      <h3 className="detail__label card__compare-heading"><ArrowLeftRight size={13} /> Comparador de precios</h3>
      <div className="card__compare-panel">
        {busy && !offers.length && !alts.length ? (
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
    </div>
  )
}
