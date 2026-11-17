// server/routes/categoryFromBody.ts
import { randomUUID } from 'node:crypto'
import { normalizeName } from '../../shared/categories.js'
import type { State } from '../types.js'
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
  const color = /^#[0-9a-f]{6}$/i.test(text(value.color)) ? text(value.color) : '#5B8DEF'
  return { name, color }
}

export function assignCategory(state: State, body: Record<string, unknown>, current: string): string {
  const request = read(body)
  if (!request) return current || 'otros'
  const key = normalizeName(request.name)
  const existing = state.settings.categories.find((category) => normalizeName(category.name) === key)
  if (existing) return existing.id
  const category = {
    id: `cat-${randomUUID().slice(0, 8)}`,
    name: request.name,
    color: request.color,
    favorite: false,
    order: state.settings.categories.length,
  }
  state.settings.categories.push(category)
  return category.id
}
