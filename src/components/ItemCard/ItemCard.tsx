// src/components/ItemCard/ItemCard.tsx
import type { CSSProperties, KeyboardEvent } from 'react'
import { ArrowUpRight, Check, Star } from 'lucide-react'
import { typeLabel } from '../../../shared/productTypes'
import { verdictFrom } from '../../../shared/priceVerdict'
import { dateLabel, daysUntil, money } from '../../lib/format'
import { summarySpecs } from '../../lib/specs'
import type { Category, Item } from '../../types'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'
import { ProductTypeIcon } from '../ProductTypeIcon/ProductTypeIcon'
import { CardDeal } from './CardDeal'
import { BuyBadge } from './BuyBadge'
import { ItemCardActions } from './ItemCardActions'
import './ItemCard.css'
import './ItemCard.media.css'
import './ItemCard.actions.css'
import './BuyBadge.css'

interface Props {
  item: Item
  category?: Category
  onOpen: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}

export function ItemCard({
  item,
  category,
  onOpen,
  onToggleFavorite,
  onToggleBought,
  onEdit,
  onDelete,
}: Props) {
  const color = category?.color ?? 'var(--accent)'
  const days = daysUntil(item.targetDate)
  const soon = days !== null && days <= 7 && !item.bought
  const specs = summarySpecs(item.specs, 3)
  const verdict = verdictFrom(item.priceStats, item.price, item.targetPrice ?? 0)

  function open(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen(item)
    }
  }

  return (
    <article
      className={`card ${item.bought ? 'is-bought' : ''}`}
      style={{ '--cat': color } as CSSProperties}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={open}
      aria-label={`Ver detalle de ${item.name}`}
    >
      <div className="card__media">
        {item.image ? (
          <img src={item.image} alt="" loading="lazy" />
        ) : (
          <span className="card__fallback" style={{ color }}>
            <ProductTypeIcon type={item.productType} size={40} />
          </span>
        )}
        <span className="card__type">
          <ProductTypeIcon type={item.productType} size={12} />
          {typeLabel(item.productType)}
        </span>
        <button
          className={`card__fav ${item.favorite ? 'is-on' : ''}`}
          onClick={(event) => {
            event.stopPropagation()
            onToggleFavorite(item)
          }}
          aria-pressed={item.favorite}
          aria-label="Marcar favorito"
        >
          <Star size={15} fill={item.favorite ? 'currentColor' : 'none'} />
        </button>
        {item.bought ? (
          <span className="card__flag">
            <Check size={11} /> Comprado
          </span>
        ) : null}
      </div>
      <div className="card__body">
        <div className="card__top">
          <span className="card__cat">
            <CategoryIcon name={category?.name ?? 'Otros'} size={13} />
            {category?.name ?? 'Sin categoría'}
          </span>
          {item.size ? <span className="card__size mono">{item.size}</span> : null}
        </div>
        <h3 className="card__name">{item.name}</h3>
        <p className="card__store">
          {item.store || 'Sin tienda'}
          {item.quantity > 1 ? ` · x${item.quantity}` : ''}
        </p>
        {specs.length ? (
          <div className="card__specs">
            {specs.map((spec) => (
              <span className="card__spec" key={spec.label}>
                <b>{spec.label}</b> {spec.value}
              </span>
            ))}
          </div>
        ) : item.notes ? (
          <p className="card__notes">{item.notes}</p>
        ) : null}
        <div className="card__foot">
          <span className="card__price mono">{money(item.price * item.quantity)}</span>
          <BuyBadge verdict={verdict} />
          {item.targetDate ? (
            <span className={`card__date mono ${soon ? 'is-soon' : ''}`}>{dateLabel(item.targetDate)}</span>
          ) : null}
        </div>
        <CardDeal item={item} />
      </div>
      <div className="card__actions">
        <span className="card__open">
          Ver detalle <ArrowUpRight size={14} />
        </span>
        <ItemCardActions
          item={item}
          onToggleBought={onToggleBought}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
    </article>
  )
}
