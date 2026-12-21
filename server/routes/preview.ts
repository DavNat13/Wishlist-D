// server/routes/preview.ts
import { Router } from 'express'
import { PRODUCT_TYPES } from '../../shared/productTypes.js'
import { classifyProduct } from '../../shared/classifyProduct.js'
import { readProduct } from '../market/reader.js'
import { applyReferential, compareOffers } from '../market/previewCompare.js'
import { searchByName } from '../market/searchByName.js'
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
    res.json(result)
  } catch (error) {
    res.status(422).json({ error: error instanceof Error ? error.message : 'preview_failed' })
  }
})

previewRouter.post('/preview/compare', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : ''
  if (name.length < 3) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const type = PRODUCT_TYPES.includes(req.body?.productType as ProductType)
    ? (req.body.productType as ProductType)
    : classifyProduct(name)
  const rawRef = typeof req.body?.marketRef === 'string' ? req.body.marketRef : ''
  const marketRef = /^solotodo:\d{1,10}$/.test(rawRef) ? rawRef : ''
  try {
    res.json(await compareOffers(name, type, marketRef))
  } catch {
    res.status(502).json({ error: 'compare_failed' })
  }
})

previewRouter.post('/preview/search', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : ''
  if (name.length < 3) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const type = PRODUCT_TYPES.includes(req.body?.productType as ProductType)
    ? (req.body.productType as ProductType)
    : classifyProduct(name)
  try {
    res.json(await searchByName(name, type))
  } catch {
    res.status(502).json({ error: 'search_failed' })
  }
})
