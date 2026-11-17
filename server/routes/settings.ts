// server/routes/settings.ts
import { Router } from 'express'
import { getDb } from '../db/client.js'
import { loadState, replaceCategories, updateSettings } from '../db/state.js'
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
  const db = await getDb()
  const budget = typeof body.monthlyBudget === 'number' && body.monthlyBudget >= 0 ? Math.round(body.monthlyBudget) : undefined
  const theme = body.theme === 'dark' || body.theme === 'light' ? (body.theme as Theme) : undefined
  await updateSettings(db, { monthlyBudget: budget, theme })
  const categories = cleanCategories(body.categories)
  if (categories && categories.length > 0) await replaceCategories(db, categories)
  res.json(await loadState(db))
})
