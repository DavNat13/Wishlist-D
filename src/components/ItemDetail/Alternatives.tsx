// src/components/ItemDetail/Alternatives.tsx
import { useEffect, useState } from 'react'
import { ExternalLink, LoaderCircle, TrendingDown } from 'lucide-react'
import { searchProducts } from '../../lib/api'
import { pickAlternatives } from '../../lib/alternatives'
import type { AlternativeOffer } from '../../lib/alternatives'
import { money } from '../../lib/format'
import { totalOf } from '../../lib/lowestPrice'
import type { Item } from '../../types'
import './Alternatives.css'

export function Alternatives({ item }: { item: Item }) {
  const [offers, setOffers] = useState<AlternativeOffer[]>([])
  const [busy, setBusy] = useState(false)
  const ownTotal = totalOf(item.price, item.shipping)

  useEffect(() => {
    if (item.name.trim().length < 4 || item.bought) return
    let alive = true
    setBusy(true)
    searchProducts({
      name: item.name,
      productType: item.productType,
      exact: true,
      url: item.url,
      store: item.store,
      specs: item.specs,
    })
      .then((result) => {
        if (!alive) return
        setOffers(pickAlternatives(result.offers, item.url, ownTotal))
      })
      .catch(() => {
        if (alive) setOffers([])
      })
      .finally(() => {
        if (alive) setBusy(false)
      })
    return () => {
      alive = false
    }
  }, [item.name, item.productType, item.url, item.store, item.specs, item.bought, ownTotal])

  if (!busy && !offers.length) return null
  return (
    <section className="detail__section alt" aria-label="Mismo producto más barato">
      <h3 className="detail__label alt__title">
        <TrendingDown size={14} /> Mismo producto más barato
        {busy ? <LoaderCircle size={13} className="spin" /> : null}
      </h3>
      {offers.length ? (
        <ul className="alt__list">
          {offers.map((offer) => (
            <li className="alt__row" key={offer.url}>
              <div className="alt__info">
                <b>{offer.store}</b>
                <small title={offer.title}>{offer.title}</small>
              </div>
              <div className="alt__price">
                <b className="mono">{money(offer.total)}</b>
                {offer.shipping != null ? (
                  <small>{offer.shipping === 0 ? 'Despacho gratis' : `Incluye ${money(offer.shipping)} despacho`}</small>
                ) : null}
                <small className="alt__save">Ahorras {money(ownTotal - offer.total)}</small>
              </div>
              <a className="icon-btn" href={offer.url} target="_blank" rel="noreferrer" aria-label={`Abrir en ${offer.store}`}>
                <ExternalLink size={15} />
              </a>
            </li>
          ))}
        </ul>
      ) : busy ? (
        <p className="market__empty">Buscando el mismo producto en otras tiendas…</p>
      ) : null}
    </section>
  )
}
