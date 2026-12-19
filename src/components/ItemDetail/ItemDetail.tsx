// src/components/ItemDetail/ItemDetail.tsx
import { CalendarDays, Check, RotateCcw, Store, Tag, Target, X } from 'lucide-react'
import { typeLabel } from '../../../shared/productTypes'
import { priceBadge } from '../../../shared/priceLabels'
import { dateLabel, daysUntil, money } from '../../lib/format'
import type { Category, Item, State } from '../../types'
import { useScrollLock } from '../../hooks/useScrollLock'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'
import { ItemMarket } from '../ItemMarket/ItemMarket'
import { ProductTypeIcon } from '../ProductTypeIcon/ProductTypeIcon'
import { ItemDetailActions } from './ItemDetailActions'
import './ItemDetail.css'
import './ItemDetail.body.css'
import './ItemDetail.media.css'

interface Props {
  item: Item
  category?: Category
  onClose: () => void
  onEdit: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onDelete: (item: Item) => void
  onState: (state: State) => void
}

export function ItemDetail({
  item,
  category,
  onClose,
  onEdit,
  onToggleFavorite,
  onToggleBought,
  onDelete,
  onState,
}: Props) {
  const days = daysUntil(item.targetDate)
  const color = category?.color ?? 'var(--accent)'

  useScrollLock()

  return (
    <div className="detail" role="dialog" aria-modal="true" aria-label={item.name}>
      <div className="detail__backdrop" aria-hidden="true" />
      <div className="detail__panel">
        <button className="detail__close" onClick={onClose} aria-label="Cerrar">
          <X size={17} />
        </button>
        <div className="detail__media">
          {item.image ? (
            <img src={item.image} alt="" />
          ) : (
            <span className="detail__fallback" style={{ color }}>
              <ProductTypeIcon type={item.productType} size={56} />
            </span>
          )}
          <span className="detail__type">
            <ProductTypeIcon type={item.productType} size={13} />
            {typeLabel(item.productType)}
          </span>
        </div>
        <div className="detail__content">
          <header className="detail__head">
            <span className="detail__cat" style={{ color }}>
              <CategoryIcon name={category?.name ?? 'Otros'} size={13} />
              {category?.name ?? 'Sin categoría'}
            </span>
            <h2 className="detail__title">{item.name}</h2>
            <p className="detail__store">
              <Store size={14} /> {item.store || 'Sin tienda'}
            </p>
          </header>

          <div className="detail__price-row">
            <span className="detail__price mono">{money(item.price * item.quantity)}</span>
            {priceBadge(item.priceKind) ? <span className="detail__tag">{item.priceLabel || priceBadge(item.priceKind)}</span> : null}
            {item.quantity > 1 ? (
              <span className="detail__qty mono">x{item.quantity} · {money(item.price)} c/u</span>
            ) : null}
          </div>

          <div className="detail__meta">
            <span>
              <CalendarDays size={14} />
              {item.targetDate
                ? `${dateLabel(item.targetDate)}${days !== null ? ` · ${days} días` : ''}`
                : 'Sin fecha objetivo'}
            </span>
            {item.targetPrice ? (
              <span className={item.price <= item.targetPrice ? 'is-target' : ''}>
                <Target size={14} />
                Objetivo {money(item.targetPrice)}
                {item.price <= item.targetPrice ? ' · En tu objetivo' : ''}
              </span>
            ) : null}
            {item.size ? (
              <span>
                <Tag size={14} /> {item.size}
              </span>
            ) : null}
            <span className={item.bought ? 'is-bought' : 'is-pending'}>
              {item.bought ? <Check size={14} /> : <RotateCcw size={14} />}
              {item.bought ? 'Comprado' : 'Pendiente'}
            </span>
          </div>

          {item.specs.length ? (
            <section className="detail__section">
              <h3 className="detail__label">Especificaciones</h3>
              <dl className="detail__specs">
                {item.specs.map((spec) => (
                  <div className="detail__spec" key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {item.notes ? (
            <section className="detail__section">
              <h3 className="detail__label">Notas</h3>
              <p className="detail__notes">{item.notes}</p>
            </section>
          ) : null}

          <ItemMarket item={item} onState={onState} />

          <ItemDetailActions
            item={item}
            onEdit={onEdit}
            onToggleFavorite={onToggleFavorite}
            onToggleBought={onToggleBought}
            onDelete={onDelete}
          />
        </div>
      </div>
    </div>
  )
}
