// server/routes/items.ts
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { mutateState } from '../store/read.js'
import type { Item } from '../types.js'
import { assignCategory } from './categoryFromBody.js'
import { buildItem } from './itemFields.js'

export const itemsRouter = Router()

itemsRouter.post('/items', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const data = buildItem(body)
  if (!data.name) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  const now = new Date().toISOString()
  const item: Item = { id: randomUUID(), ...data, createdAt: now, updatedAt: now }
  const state = await mutateState((current) => {
    item.categoryId = assignCategory(current, body, data.categoryId)
    current.items.unshift(item)
  })
  res.json(state)
})

itemsRouter.put('/items/:id', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  let missing = false
  let notFound = false
  const state = await mutateState((current) => {
    const item = current.items.find((entry) => entry.id === req.params.id)
    if (!item) {
      notFound = true
      return
    }
    const patch = buildItem({ ...item, ...body })
    if (!patch.name) {
      missing = true
      return
    }
    patch.categoryId = assignCategory(current, body, patch.categoryId)
    Object.assign(item, patch, { updatedAt: new Date().toISOString() })
    if (patch.bought) {
      item.boughtAt = item.boughtAt ?? new Date().toISOString()
    } else {
      item.boughtAt = null
    }
  })
  if (notFound) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  if (missing) {
    res.status(400).json({ error: 'name_required' })
    return
  }
  res.json(state)
})

itemsRouter.delete('/items/:id', async (req, res) => {
  let found = false
  const state = await mutateState((current) => {
    found = current.items.some((entry) => entry.id === req.params.id)
    current.items = current.items.filter((entry) => entry.id !== req.params.id)
  })
  if (!found) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  res.json(state)
})
