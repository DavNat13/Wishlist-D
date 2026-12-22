// src/components/ItemDetail/PriceSummary.tsx
import { priceBadge } from '../../../shared/priceLabels'
import { DEAL_LABEL, dealVerdict, hasEnoughHistory, lowLabel } from '../../../shared/priceVerdict'
import { money } from '../../lib/format'
import { lowestPrice } from '../../lib/lowestPrice'
import type { Item } from '../../types'
import './ItemDetail.flags.css'

export function PriceSummary({ item }: { item: Item }) {
  const low = lowestPrice(item)
  const normal = low.fromOffer ? (low.price < item.price * 0.97 ? low.normalPrice : null) : item.normalPrice
  const insight = hasEnoughHistory(item.priceInsight) ? item.priceInsight : null
  const deal = item.bought ? 'unknown' : dealVerdict(low.price, normal, insight?.median ?? null)
  const lowTag = item.bought ? '' : lowLabel(low.price, insight?.lowest)
  return (
    <>
      <div className="detail__price-row">
        <span className="detail__price mono">{money(low.total * item.quantity)}</span>
        {priceBadge(item.priceKind) ? <span className="detail__tag">{item.priceLabel || priceBadge(item.priceKind)}</span> : null}
        {item.quantity > 1 ? (
          <span className="detail__qty mono">x{item.quantity} · {money(low.price)} c/u</span>
        ) : null}
      </div>
      {low.shipping != null || low.fromOffer || deal !== 'unknown' || lowTag ? (
        <div className="detail__flags">
          {low.fromOffer ? (
            <span className="detail__best">Mejor en {low.store} · ahorras {money(low.saving)}</span>
          ) : null}
          {low.shipping != null ? (
            <span>
              {low.shipping === 0 ? 'Despacho gratis' : `Despacho ${money(low.shipping)} · Total ${money(low.total)}`}
            </span>
          ) : null}
          {deal !== 'unknown' ? <span className={`detail__deal detail__deal--${deal}`}>{DEAL_LABEL[deal]}</span> : null}
          {lowTag ? <span className="detail__low">{lowTag}</span> : null}
        </div>
      ) : null}
    </>
  )
}
