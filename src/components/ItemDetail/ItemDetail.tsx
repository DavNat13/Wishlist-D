// src/components/ItemDetail/ItemDetail.tsx
import { useEffect } from 'react'
import { CalendarDays, Check, ExternalLink, Pencil, RotateCcw, Star, Store, Tag, Trash2, X } from 'lucide-react'
import { typeLabel } from '../../../shared/productTypes'
import { dateLabel, daysUntil, money } from '../../lib/format'
import type { Category, Item } from '../../types'
import { CategoryIcon } from '../CategoryIcon/CategoryIcon'
import { ProductTypeIcon } from '../ProductTypeIcon/ProductTypeIcon'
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
}

export function ItemDetail({
  item,
  category,
  onClose,
  onEdit,
  onToggleFavorite,
  onToggleBought,
  onDelete,
}: Props) {
  const days = daysUntil(item.targetDate)
  const color = category?.color ?? 'var(--accent)'

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="detail" role="dialog" aria-modal="true" aria-label={item.name}>
      <button className="detail__backdrop" onClick={onClose} aria-label="Cerrar" />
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

          <footer className="detail__actions">
            <button
              className={`btn ${item.favorite ? 'is-fav' : ''}`}
              onClick={() => onToggleFavorite(item)}
              aria-pressed={item.favorite}
            >
              <Star size={16} fill={item.favorite ? 'currentColor' : 'none'} />
              Favorito
            </button>
            <button className="btn" onClick={() => onToggleBought(item)}>
              {item.bought ? <RotateCcw size={16} /> : <Check size={16} />}
              {item.bought ? 'Pendiente' : 'Comprado'}
            </button>
            <button className="btn btn--primary" onClick={() => onEdit(item)}>
              <Pencil size={16} /> Editar
            </button>
            {item.url ? (
              <a className="btn" href={item.url} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> Tienda
              </a>
            ) : null}
            <button className="btn btn--danger detail__delete" onClick={() => onDelete(item)} aria-label="Eliminar">
              <Trash2 size={16} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
