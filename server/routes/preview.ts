// server/routes/preview.ts
import { Router } from 'express'
import { PRODUCT_TYPES } from '../../shared/productTypes.js'
import { classifyProduct } from '../../shared/classifyProduct.js'
import { readProduct } from '../market/reader.js'
import { contextFromParts } from '../market/context.js'
import { applyReferential, compareOffers } from '../market/previewCompare.js'
import { searchByName } from '../market/searchByName.js'
import type { ProductContext } from '../market/context.js'
import type { ProductType } from '../types.js'

export const previewRouter = Router()

previewRouter.post('/preview', async (req, res) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
  if (!/^https?:\/\//i.test(url)) {
    res.status(400).json({ error: 'invalid_url' })
    return
  }
  try {
    const result = await readProduct(url)
    if (result.price == null && result.name) await applyReferential(result, url)
    if (!result.name) result.needsName = true
    res.json(result)
  } catch (error) {
    res.status(422).json({ error: error instanceof Error ? error.message : 'preview_failed' })
  }
})

function bodyType(body: { productType?: unknown }, name: string): ProductType {
  if (PRODUCT_TYPES.includes(body.productType as ProductType)) return body.productType as ProductType
  return PRODUCT_TYPES.includes(classifyProduct(name)) ? classifyProduct(name) : 'other'
}

function bodyContext(body: Record<string, unknown>, name: string): ProductContext {
  const specs = Array.isArray(body.specs) ? body.specs.filter((entry): entry is { label: string; value: string } =>
    Boolean(entry && typeof entry.label === 'string' && typeof entry.value === 'string')) : []
  return contextFromParts({
    name,
    url: typeof body.url === 'string' ? body.url : '',
    store: typeof body.store === 'string' ? body.store : '',
    brand: typeof body.brand === 'string' ? body.brand : '',
    specs,
  })
}

previewRouter.post('/preview/compare', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
  if (name.length < 3) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const type = bodyType(body, name)
  const rawRef = typeof body.marketRef === 'string' ? body.marketRef : ''
  const marketRef = /^solotodo:\d{1,10}$/.test(rawRef) ? rawRef : ''
  try {
    res.json(await compareOffers(name, type, marketRef, bodyContext(body, name)))
  } catch {
    res.status(502).json({ error: 'compare_failed' })
  }
})

previewRouter.post('/preview/search', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
  if (name.length < 3) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const type = bodyType(body, name)
  try {
    res.json(await searchByName(name, type, { exact: body.exact === true, context: bodyContext(body, name) }))
  } catch {
    res.status(502).json({ error: 'search_failed' })
  }
})
