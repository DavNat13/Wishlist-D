// src/components/ProductTypeIcon/ProductTypeIcon.tsx
import {
  Backpack,
  Camera,
  Footprints,
  Gamepad2,
  Headphones,
  Laptop,
  Monitor,
  Package,
  Shirt,
  Smartphone,
  Tablet,
  Tv,
  WashingMachine,
  Watch,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ProductType } from '../../types'

const ICONS: Record<ProductType, LucideIcon> = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tablet: Tablet,
  tv: Tv,
  audio: Headphones,
  console: Gamepad2,
  camera: Camera,
  smartwatch: Watch,
  appliance: WashingMachine,
  clothing: Shirt,
  shoes: Footprints,
  accessory: Backpack,
  other: Package,
}

interface Props {
  type: ProductType
  size?: number
  className?: string
}

export function ProductTypeIcon({ type, size = 18, className }: Props) {
  const Icon = ICONS[type] ?? Package
  return <Icon size={size} className={className} strokeWidth={1.8} aria-hidden="true" />
}
