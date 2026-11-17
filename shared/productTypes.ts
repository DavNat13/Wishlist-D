// shared/productTypes.ts
export type ProductType =
  | 'phone'
  | 'laptop'
  | 'desktop'
  | 'tablet'
  | 'tv'
  | 'audio'
  | 'console'
  | 'camera'
  | 'smartwatch'
  | 'appliance'
  | 'clothing'
  | 'shoes'
  | 'accessory'
  | 'other'

export interface SpecField {
  label: string
}

export interface Spec {
  label: string
  value: string
}

export const PRODUCT_TYPES: ProductType[] = [
  'phone',
  'laptop',
  'desktop',
  'tablet',
  'tv',
  'audio',
  'console',
  'camera',
  'smartwatch',
  'appliance',
  'clothing',
  'shoes',
  'accessory',
  'other',
]

export const PRODUCT_LABELS: Record<ProductType, string> = {
  phone: 'Celular',
  laptop: 'Notebook',
  desktop: 'PC de escritorio',
  tablet: 'Tablet',
  tv: 'TV',
  audio: 'Audio',
  console: 'Consola',
  camera: 'Cámara',
  smartwatch: 'Smartwatch',
  appliance: 'Electrodoméstico',
  clothing: 'Ropa',
  shoes: 'Calzado',
  accessory: 'Accesorio',
  other: 'Otro',
}

export const PRODUCT_SCHEMA: Record<ProductType, string[]> = {
  phone: ['Marca', 'Modelo', 'Almacenamiento', 'RAM', 'Pantalla', 'Batería', 'Color', 'Conectividad'],
  laptop: ['Marca', 'Modelo', 'Procesador', 'RAM', 'Almacenamiento', 'Pantalla', 'Gráficos', 'Sistema'],
  desktop: ['Procesador', 'Gráficos', 'RAM', 'Almacenamiento', 'Fuente', 'Gabinete', 'Sistema'],
  tablet: ['Marca', 'Modelo', 'Almacenamiento', 'RAM', 'Pantalla', 'Conectividad'],
  tv: ['Marca', 'Modelo', 'Pulgadas', 'Resolución', 'Panel', 'Frecuencia', 'Smart TV'],
  audio: ['Tipo', 'Marca', 'Modelo', 'ANC', 'Batería', 'Conectividad'],
  console: ['Marca', 'Modelo', 'Almacenamiento', 'Edición', 'Incluye'],
  camera: ['Marca', 'Modelo', 'Sensor', 'Resolución', 'Lentes', 'Video'],
  smartwatch: ['Marca', 'Modelo', 'Tamaño', 'Conectividad', 'Batería', 'GPS'],
  appliance: ['Tipo', 'Marca', 'Modelo', 'Capacidad', 'Eficiencia', 'Dimensiones', 'Garantía'],
  clothing: ['Color', 'Material', 'Género', 'Corte'],
  shoes: ['Color', 'Material', 'Uso'],
  accessory: ['Tipo', 'Material', 'Color'],
  other: [],
}

export function schemaFor(type: ProductType): string[] {
  return PRODUCT_SCHEMA[type] ?? []
}

export function typeLabel(type: ProductType): string {
  return PRODUCT_LABELS[type] ?? 'Otro'
}
