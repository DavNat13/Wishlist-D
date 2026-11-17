// src/components/ItemGrid/ItemGrid.tsx
import type { Category, Item } from '../../types'
import { ItemCard } from '../ItemCard/ItemCard'

interface Props {
  items: Item[]
  categories: Category[]
  onOpen: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}

export function ItemGrid({
  items,
  categories,
  onOpen,
  onToggleFavorite,
  onToggleBought,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="grid">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          category={categories.find((category) => category.id === item.categoryId)}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onToggleBought={onToggleBought}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
