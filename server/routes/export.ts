// server/routes/export.ts
import { Router } from 'express'
import { getDb } from '../db/client.js'
import { loadState } from '../db/state.js'

export const exportRouter = Router()

const HEADERS = ['nombre', 'precio', 'cantidad', 'categoria', 'tienda', 'estado', 'favorito', 'talla', 'fecha_objetivo', 'url', 'notas', 'precio_objetivo', 'precio_pagado', 'ahorro']

function cell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

exportRouter.get('/export.csv', async (_req, res) => {
  const state = await loadState(await getDb())
  const names = new Map(state.settings.categories.map((category) => [category.id, category.name]))
  const rows = state.items.map((item) => [
    item.name,
    item.price,
    item.quantity,
    names.get(item.categoryId) ?? item.categoryId,
    item.store,
    item.bought ? 'comprado' : 'pendiente',
    item.favorite ? 'si' : 'no',
    item.size,
    item.targetDate ?? '',
    item.url,
    item.notes,
    item.targetPrice ?? '',
    item.paidPrice ?? '',
    item.savedAmount,
  ].map(cell).join(';'))
  const csv = [HEADERS.join(';'), ...rows].join('\r\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="wishlist.csv"')
  res.send(`\uFEFF${csv}`)
})
