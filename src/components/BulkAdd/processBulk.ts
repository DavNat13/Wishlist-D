// src/components/BulkAdd/processBulk.ts
import { suggestedCategoryId } from '../../../shared/categories'
import { isPlaceholderName } from '../../../shared/text'
import { findDuplicateUrl } from '../../../shared/url'
import { DuplicateError } from '../../lib/api'
import type { ItemPayload } from '../../lib/api'
import { parseUrlList } from '../../lib/bulk'
import type { BulkResult } from '../../lib/bulk'
import type { PreviewResult, State } from '../../types'

interface Dependencies {
  data: State
  preview: (url: string) => Promise<PreviewResult>
  create: (payload: ItemPayload) => Promise<State>
  onCompare: (id: string) => void | Promise<void>
  onProgress?: (results: BulkResult[]) => void
}

export async function processBulk(text: string, deps: Dependencies): Promise<BulkResult[]> {
  const results = parseUrlList(text).lines
  let data = deps.data
  const publish = () => deps.onProgress?.(results.map((row) => ({ ...row })))
  publish()
  for (const row of results) {
    if (row.status !== 'pending') continue
    const duplicate = findDuplicateUrl(data.items, row.url)
    if (duplicate) {
      Object.assign(row, { status: 'duplicate', name: duplicate.name })
      publish()
      continue
    }
    let product: PreviewResult
    try {
      product = await deps.preview(row.url)
    } catch {
      Object.assign(row, { status: 'error', message: 'No pude leer el link' })
      publish()
      continue
    }
    const categories = data.settings.categories
    const name = isPlaceholderName(product.name) ? '' : product.name.trim()
    if (!name || product.needsName) {
      Object.assign(row, { status: 'error', message: 'Falta el nombre: la tienda bloqueó la lectura. Agrégalo desde el formulario.' })
      publish()
      continue
    }
    const categoryId = suggestedCategoryId(categories, product.productType, name, row.url)
      ?? categories.find((category) => category.id === 'otros')?.id ?? categories[0]?.id ?? 'otros'
    let createdId: string | undefined
    try {
      const previousIds = new Set(data.items.map((item) => item.id))
      data = await deps.create({
        name, url: row.url, categoryId,
        price: product.currency && product.currency.toUpperCase() !== 'CLP' ? 0 : product.price ?? 0,
        image: product.image, store: product.store, productType: product.productType,
        specs: product.specs, sizeSystem: product.sizeSystem, marketRef: product.marketRef,
      })
      createdId = data.items.find((item) => !previousIds.has(item.id) && item.url === row.url)?.id
        ?? data.items.find((item) => !previousIds.has(item.id))?.id
      Object.assign(row, { status: 'added', name })
    } catch (error) {
      if (error instanceof DuplicateError) Object.assign(row, { status: 'duplicate', name: error.itemName })
      else Object.assign(row, { status: 'error', message: 'No pude guardar el link' })
    }
    publish()
    if (createdId) {
      try { void Promise.resolve(deps.onCompare(createdId)).catch(() => {}) } catch {}
    }
  }
  return results
}
