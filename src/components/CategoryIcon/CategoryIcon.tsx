// src/components/CategoryIcon/CategoryIcon.tsx
import { Backpack, Cpu, Dumbbell, Footprints, House, Laptop, Shirt, Tag } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { normalizeName } from '../../../shared/categories'

interface Props {
  name: string
  size?: number
  className?: string
}

export function iconFor(name: string): LucideIcon {
  const key = normalizeName(name)
  if (key.includes('deporte')) return Dumbbell
  if (key.includes('tecnologia') || key.includes('electronica')) return Cpu
  if (key.includes('informatica')) return Laptop
  if (key.includes('hogar') || key.includes('casa')) return House
  if (key.includes('ropa') || key.includes('vestuario') || key.includes('moda')) return Shirt
  if (key.includes('calzado') || key.includes('zapatilla')) return Footprints
  if (key.includes('accesorio')) return Backpack
  return Tag
}

export function CategoryIcon({ name, size = 16, className }: Props) {
  const Icon = iconFor(name)
  return <Icon size={size} className={className} strokeWidth={1.9} aria-hidden="true" />
}
