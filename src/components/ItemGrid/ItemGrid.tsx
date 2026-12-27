// src/components/ItemGrid/ItemGrid.tsx
import type { Category, Item } from '../../types'
import { ItemCard } from '../ItemCard/ItemCard'

interface Props {
  items: Item[]
  categories: Category[]
  compareIds: string[]
  onOpen: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onToggleCompare: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}

export function ItemGrid({
  items,
  categories,
  compareIds,
  onOpen,
  onToggleFavorite,
  onToggleBought,
  onToggleCompare,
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
          compared={compareIds.includes(item.id)}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onToggleBought={onToggleBought}
          onToggleCompare={onToggleCompare}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
