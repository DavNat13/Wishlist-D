// src/lib/specs.ts
import { schemaFor } from '../../shared/productTypes'
import type { Item, ProductType, Spec } from '../types'

export function specValue(specs: Spec[], label: string): string {
  return specs.find((spec) => spec.label === label)?.value ?? ''
}

export function withSpec(specs: Spec[], label: string, value: string): Spec[] {
  const next = specs.filter((spec) => spec.label !== label)
  if (value.trim()) next.push({ label, value: value.trim() })
  return next
}

export function fieldsFor(type: ProductType, specs: Spec[]): string[] {
  const base = schemaFor(type)
  const extra = specs.map((spec) => spec.label).filter((label) => !base.includes(label))
  return [...base, ...extra]
}

export function mergeSpecs(existing: Spec[], incoming: Spec[]): Spec[] {
  const map = new Map(existing.map((spec) => [spec.label, spec.value]))
  for (const spec of incoming) {
    if (spec.label && spec.value) map.set(spec.label, spec.value)
  }
  return Array.from(map, ([label, value]) => ({ label, value }))
}

export function summarySpecs(specs: Spec[], limit = 3): Spec[] {
  return specs.filter((spec) => spec.value.trim()).slice(0, limit)
}

export function cleanSpecs(specs: Spec[]): Spec[] {
  return specs
    .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() }))
    .filter((spec) => spec.label && spec.value)
}

export interface SpecDiff {
  label: string
  a: string
  b: string
  differs: boolean
}

export function similarItems(item: Item, items: Item[]): Item[] {
  if (!item.specs.length) return []
  const labels = new Set(item.specs.map((spec) => spec.label))
  const shared = (other: Item) => other.specs.filter((spec) => labels.has(spec.label)).length
  return items
    .filter((other) => other.id !== item.id && other.productType === item.productType && other.specs.length > 0)
    .filter((other) => other.productType !== 'other' || shared(other) > 0)
    .sort((a, b) => shared(b) - shared(a) || a.name.localeCompare(b.name))
}

export function compareSpecs(base: Spec[], other: Spec[]): SpecDiff[] {
  const a = new Map(base.map((spec) => [spec.label, spec.value]))
  const b = new Map(other.map((spec) => [spec.label, spec.value]))
  const labels = Array.from(new Set([...a.keys(), ...b.keys()]))
  return labels
    .map((label) => {
      const left = a.get(label) ?? ''
      const right = b.get(label) ?? ''
      return { label, a: left, b: right, differs: left !== right }
    })
    .filter((row) => row.a || row.b)
}
