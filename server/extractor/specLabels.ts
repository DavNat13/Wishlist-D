// server/extractor/specLabels.ts
const ALIASES: Record<string, string> = {
  marca: 'Marca',
  brand: 'Marca',
  fabricante: 'Marca',
  modelo: 'Modelo',
  model: 'Modelo',
  almacenamiento: 'Almacenamiento',
  storage: 'Almacenamiento',
  'memoria interna': 'Almacenamiento',
  rom: 'Almacenamiento',
  disco: 'Almacenamiento',
  ssd: 'Almacenamiento',
  ram: 'RAM',
  'memoria ram': 'RAM',
  memoria: 'RAM',
  pantalla: 'Pantalla',
  display: 'Pantalla',
  'tamano de pantalla': 'Pantalla',
  bateria: 'Batería',
  battery: 'Batería',
  color: 'Color',
  conectividad: 'Conectividad',
  red: 'Conectividad',
  '5g': 'Conectividad',
  procesador: 'Procesador',
  processor: 'Procesador',
  cpu: 'Procesador',
  graficos: 'Gráficos',
  gpu: 'Gráficos',
  'tarjeta grafica': 'Gráficos',
  sistema: 'Sistema',
  'sistema operativo': 'Sistema',
  os: 'Sistema',
  pulgadas: 'Pulgadas',
  resolucion: 'Resolución',
  'resolution': 'Resolución',
  panel: 'Panel',
  frecuencia: 'Frecuencia',
  'tasa de refresco': 'Frecuencia',
  hz: 'Frecuencia',
  'smart tv': 'Smart TV',
  tipo: 'Tipo',
  type: 'Tipo',
  anc: 'ANC',
  'cancelacion de ruido': 'ANC',
  sensor: 'Sensor',
  lentes: 'Lentes',
  lente: 'Lentes',
  video: 'Video',
  edicion: 'Edición',
  incluye: 'Incluye',
  contenido: 'Incluye',
  capacidad: 'Capacidad',
  eficiencia: 'Eficiencia',
  'consumo energetico': 'Eficiencia',
  dimensiones: 'Dimensiones',
  medidas: 'Dimensiones',
  garantia: 'Garantía',
  material: 'Material',
  genero: 'Género',
  corte: 'Corte',
  uso: 'Uso',
  tamano: 'Tamaño',
  gps: 'GPS',
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function canonicalLabel(raw: string): string | null {
  const key = normalize(raw)
  if (!key) return null
  if (ALIASES[key]) return ALIASES[key]
  const partial = Object.keys(ALIASES).find((alias) => alias.length >= 4 && key.includes(alias))
  return partial ? ALIASES[partial] : null
}

export function cleanValue(raw: string): string {
  const value = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
  const key = value.toLowerCase()
  if (!value || ['null', 'undefined', 'n/a', 'na', 'ninguno', 'sin informacion', '-'].includes(key)) return ''
  return value
}
