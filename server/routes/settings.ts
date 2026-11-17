// server/routes/settings.ts
import { Router } from 'express'
import { mutateState } from '../store/read.js'
import type { Category, Theme } from '../types.js'

export const settingsRouter = Router()

function cleanCategories(value: unknown): Category[] | null {
  if (!Array.isArray(value)) return null
  return value.slice(0, 24).map((raw, index) => {
    const category = raw as Partial<Category>
    return {
      id: String(category.id ?? `cat-${index}`).slice(0, 40),
      name: String(category.name ?? 'Categoría').slice(0, 40),
      color: /^#[0-9a-f]{6}$/i.test(String(category.color)) ? String(category.color) : '#3DD6D0',
      favorite: Boolean(category.favorite),
      order: index,
    }
  })
}

settingsRouter.put('/settings', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>
  const state = await mutateState((current) => {
    if (typeof body.monthlyBudget === 'number' && body.monthlyBudget >= 0) {
      current.settings.monthlyBudget = Math.round(body.monthlyBudget)
    }
    if (body.theme === 'dark' || body.theme === 'light') {
      current.settings.theme = body.theme as Theme
    }
    const categories = cleanCategories(body.categories)
    if (categories && categories.length > 0) current.settings.categories = categories
  })
  res.json(state)
})
