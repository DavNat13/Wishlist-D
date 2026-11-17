// server/extractor/specMerge.ts
import type { ProductType, Spec } from '../../shared/productTypes.js'
import { schemaFor } from '../../shared/productTypes.js'
import { canonicalLabel, cleanValue } from './specLabels.js'

export function buildSpecs(type: ProductType, sources: Array<Record<string, string>>): Spec[] {
  const merged: Record<string, string> = {}
  for (const source of sources) {
    for (const [rawLabel, rawValue] of Object.entries(source)) {
      const label = canonicalLabel(rawLabel) ?? rawLabel
      const value = cleanValue(rawValue)
      if (label && value && !merged[label]) merged[label] = value
    }
  }
  return schemaFor(type)
    .filter((label) => Boolean(merged[label]))
    .map((label) => ({ label, value: merged[label] }))
}
