// src/components/ItemModal/PreviewOffers.tsx
import { useEffect, useRef, useState } from 'react'
import { ExternalLink, LoaderCircle } from 'lucide-react'
import { priceBadge } from '../../../shared/priceLabels'
import { comparePreview } from '../../lib/api'
import { money } from '../../lib/format'
import type { OfferSummary, ProductType, Spec } from '../../types'
import { SellerTag } from '../ItemMarket/SellerTag'
import './PreviewOffers.css'

interface Props {
  name: string
  productType: ProductType
  marketRef: string
  url?: string
  store?: string
  specs?: Spec[]
  initial?: OfferSummary[]
  onUse: (offer: OfferSummary) => void
}

function failedLabel(names: string[]): string {
  if (names.length <= 4) return names.join(', ')
  return `${names.slice(0, 4).join(', ')} y ${names.length - 4} más`
}

export function PreviewOffers({ name, productType, marketRef, url = '', store = '', specs = [], initial, onUse }: Props) {
  const [offers, setOffers] = useState<OfferSummary[]>(initial ?? [])
  const [failed, setFailed] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const specKey = specs.filter((spec) => /^(marca|color|g[eé]nero)$/i.test(spec.label))
    .map((spec) => `${spec.label}:${spec.value}`).join(',')
  const key = `${name.trim().toLowerCase()}|${productType}|${marketRef}|${store}|${url}|${specKey}`
  const last = useRef('')

  useEffect(() => {
    if (initial?.length) setOffers(initial)
  }, [initial])

  useEffect(() => {
    const trimmed = name.trim()
    if (trimmed.length < 4 || key === last.current) return
    const timer = setTimeout(() => {
      last.current = key
      const ticket = ++latest.current
      setBusy(true)
      comparePreview({ name: trimmed, productType, marketRef, url, store, specs })
        .then((result) => {
          if (ticket !== latest.current) return
          setOffers(result.offers)
          setFailed(result.failed)
        })
        .catch(() => {
          if (ticket === latest.current) setFailed(['comparador'])
        })
        .finally(() => {
          if (ticket === latest.current) setBusy(false)
        })
    }, 500)
    return () => clearTimeout(timer)
  }, [key, name, productType, marketRef, url, store, specs])

  if (name.trim().length < 4) return null
  return (
    <section className="preview-offers" aria-label="Ofertas en otras tiendas">
      <div className="preview-offers__head">
        <h3 className="detail__label">Otras tiendas</h3>
        {busy ? (
          <span className="preview-offers__busy">
            <LoaderCircle size={13} className="spin" /> Buscando…
          </span>
        ) : null}
      </div>
      {offers.length ? (
        <ul className="offers">
          {offers.slice(0, 6).map((offer, index) => (
            <li className={`offers__row offers__row--pick ${index === 0 ? 'is-best' : ''}`} key={offer.url}>
              <div className="offers__store">
                <span>{offer.store}</span>
                <small title={offer.title}>{offer.title}</small>
                <SellerTag offer={offer} itemName={name} />
              </div>
              <div className="offers__price">
                <b className="mono">{money(offer.price + (offer.shipping ?? 0))}</b>
                {offer.shipping != null ? (
                  <small className="offers__ship">{offer.shipping === 0 ? 'Despacho gratis' : `Incluye ${money(offer.shipping)} despacho`}</small>
                ) : null}
                {priceBadge(offer.priceKind) ? (
                  <span className={`offer__tag offer__tag--${offer.priceKind}`}>
                    {offer.priceLabel || priceBadge(offer.priceKind)}
                  </span>
                ) : null}
              </div>
              <button className="btn btn--sm" type="button" onClick={() => onUse(offer)}>Usar</button>
              <a className="icon-btn offers__go" href={offer.url} target="_blank" rel="noreferrer" aria-label={`Abrir en ${offer.store}`}>
                <ExternalLink size={15} />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {!offers.length && !busy && !failed.length ? (
        <p className="preview-offers__empty">Sin ofertas en otras tiendas todavía.</p>
      ) : null}
      {failed.length && !busy ? (
        <p className="preview-offers__failed">Sin respuesta de: {failedLabel(failed)}</p>
      ) : null}
    </section>
  )
}
