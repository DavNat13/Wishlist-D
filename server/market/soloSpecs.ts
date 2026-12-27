// server/market/soloSpecs.ts
import type { ProductType, Spec } from '../../shared/productTypes.js'

type Raw = Record<string, unknown>

function str(raw: Raw, ...keys: string[]): string {
  for (const key of keys) {
    const value = raw[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return String(value)
  }
  return ''
}

function flag(raw: Raw, key: string): string {
  const value = raw[key]
  if (typeof value !== 'boolean') return ''
  return value ? 'Sí' : 'No'
}

function cleanModel(value: string, brand: string): string {
  let text = value.replace(/\s*\[[^\]]*\]\s*$/, '').replace(/\s*\([^)]*\)\s*$/, '').trim()
  if (brand && text.toLowerCase().startsWith(brand.toLowerCase() + ' ')) text = text.slice(brand.length).trim()
  return text || value.trim()
}

function battery(raw: Raw): string {
  const pretty = str(raw, 'pretty_battery', 'pretty_battery_mah')
  if (pretty) return pretty
  const mah = str(raw, 'battery_mah')
  return mah ? `${mah} mAh` : ''
}

function storage(raw: Raw): string {
  const direct = str(raw, 'internal_storage_unicode', 'c_model_storage_capacity_unicode', 'storage_capacity_unicode', 'capacity_unicode')
  if (direct) return direct
  const drives = raw.storage_drive
  if (!Array.isArray(drives)) return ''
  return drives.map((entry) => str((entry ?? {}) as Raw, 'capacity_unicode', 'unicode')).filter(Boolean).join(' + ')
}

function connectivity(raw: Raw): string {
  const direct = str(raw, 'network_generation_unicode', 'cell_connectivity_unicode', 'connectivity_unicode')
  if (direct) return direct
  if (raw.has_bluetooth === true) return 'Bluetooth'
  if (raw.has_wifi === true) return 'Wi-Fi'
  return ''
}

function efficiency(raw: Raw): string {
  const value = str(raw, 'energy_efficiency_unicode', 'washing_energy_efficiency_unicode')
  return value.toLowerCase() === 'desconocido' ? '' : value
}

function specsFor(type: ProductType, raw: Raw, name: string, brand: string): Record<string, string> {
  const brandValue = brand || str(raw, 'brand_unicode', 'line_brand_unicode')
  const model = cleanModel(str(raw, 'base_model_name', 'base_model_unicode', 'model_name', 'family_unicode', 'line_unicode', 'unicode') || name, brandValue)
  const common = { Marca: brandValue, Modelo: model }
  switch (type) {
    case 'phone':
      return {
        ...common, Almacenamiento: str(raw, 'internal_storage_unicode'), RAM: str(raw, 'ram_unicode'),
        Pantalla: str(raw, 'screen_size_unicode'), Batería: battery(raw), Color: str(raw, 'color_unicode'),
        Conectividad: str(raw, 'network_generation_unicode'),
      }
    case 'laptop':
    case 'desktop':
      return {
        ...common, Procesador: str(raw, 'processor_unicode'), RAM: str(raw, 'ram_quantity_unicode'),
        Almacenamiento: storage(raw), Pantalla: str(raw, 'screen_size_unicode'),
        Gráficos: str(raw, 'processor_gpu_unicode'), Sistema: str(raw, 'operating_system_unicode'),
        Fuente: str(raw, 'power_adapter_unicode'),
      }
    case 'tablet':
      return {
        ...common, Almacenamiento: str(raw, 'internal_storage_unicode'), RAM: str(raw, 'ram_unicode'),
        Pantalla: str(raw, 'screen_size_unicode'), Conectividad: connectivity(raw),
      }
    case 'tv':
      return {
        ...common, Pulgadas: str(raw, 'size_unicode'), Resolución: str(raw, 'resolution_unicode'),
        Panel: str(raw, 'display_unicode'), Frecuencia: str(raw, 'refresh_rate_unicode'),
        'Smart TV': str(raw, 'operating_system_unicode'),
      }
    case 'audio':
      return {
        Tipo: str(raw, 'type_unicode'), ...common, ANC: flag(raw, 'has_active_noise_cancelling'),
        Batería: battery(raw), Conectividad: connectivity(raw),
      }
    case 'console':
      return { ...common, Almacenamiento: storage(raw) }
    case 'smartwatch':
      return {
        ...common, Tamaño: str(raw, 'size_unicode'), Conectividad: connectivity(raw),
        Batería: battery(raw), GPS: flag(raw, 'has_gps'),
      }
    case 'appliance':
      return {
        Tipo: str(raw, 'type_unicode', 'o_type_unicode', 'w_type_unicode', 'v_type_unicode'), ...common,
        Capacidad: str(raw, 'capacity_unicode') || (str(raw, 'capacity') ? `${str(raw, 'capacity')} L` : ''),
        Eficiencia: efficiency(raw),
      }
    case 'camera':
      return {
        ...common, Sensor: str(raw, 'sensor_unicode'), Resolución: str(raw, 'resolution_unicode'),
        Lentes: str(raw, 'lens_unicode', 'lenses_unicode'), Video: str(raw, 'video_unicode'),
      }
    case 'accessory':
      return { Tipo: str(raw, 'type_unicode'), Material: str(raw, 'material_unicode'), Color: str(raw, 'color_unicode') }
    case 'clothing':
    case 'shoes':
      return {
        Color: str(raw, 'color_unicode'), Material: str(raw, 'material_unicode'),
        Género: str(raw, 'gender_unicode'), Uso: str(raw, 'usage_unicode'),
      }
    default:
      return {}
  }
}

export function soloSpecs(raw: Raw | null | undefined, type: ProductType, name = '', brand = ''): Spec[] {
  if (!raw || typeof raw !== 'object') return []
  return Object.entries(specsFor(type, raw, name, brand))
    .filter(([, value]) => Boolean(value.trim()))
    .map(([label, value]) => ({ label, value: value.trim() }))
}

export function soloBrand(raw: Raw | null | undefined, fallback = ''): string {
  if (fallback) return fallback
  return raw ? str(raw, 'brand_unicode', 'line_brand_unicode') : ''
}
