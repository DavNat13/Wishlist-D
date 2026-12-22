// server/routes/categoryFromBody.ts
import { randomUUID } from 'node:crypto'
import { normalizeName } from '../../shared/categories.js'
import type { Db } from '../db/client.js'
import { insertCategory, loadCategories } from '../db/state.js'
import { text } from './itemFields.js'

interface NewCategory {
  name: string
  color: string
}

function read(body: Record<string, unknown>): NewCategory | null {
  const raw = body.newCategory
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  const name = text(value.name).trim().slice(0, 40)
  if (!name) return null
  const color = /^#[0-9a-f]{6}$/i.test(text(value.color)) ? text(value.color) : '#0033A0'
  return { name, color }
}

export async function assignCategory(db: Db, body: Record<string, unknown>, current: string): Promise<string> {
  const request = read(body)
  if (!request) return current || 'otros'
  const key = normalizeName(request.name)
  const categories = await loadCategories(db)
  const existing = categories.find((category) => normalizeName(category.name) === key)
  if (existing) return existing.id
  const category = {
    id: `cat-${randomUUID().slice(0, 8)}`,
    name: request.name,
    color: request.color,
    favorite: false,
    order: categories.length,
  }
  await insertCategory(db, category)
  return category.id
}
