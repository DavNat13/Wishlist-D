// src/tests/purchase.test.ts
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { buildItem } from '../../server/routes/itemFields'
import type { Item, State } from '../../shared/types'

process.env.DATABASE_URL = 'memory://'
const { getDb } = await import('../../server/db/client')
const { itemsRouter } = await import('../../server/routes/items')
let server: Server
let base: string

beforeAll(async () => {
  await getDb()
  server = express().use(express.json()).use(itemsRouter).listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(async () => {
  server.close()
  await (await getDb()).close()
})

async function save(body: Record<string, unknown>, id?: string): Promise<Item> {
  const response = await fetch(`${base}/items${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  expect(response.status).toBe(200)
  const state = await response.json() as State
  return state.items.find((item) => id ? item.id === id : item.name === body.name)!
}

it('limpia el pago pendiente y calcula compra inicial ignorando campos reservados', async () => {
  const pending = await save({ name: 'Pendiente', price: 30000, paidPrice: 5000, boughtAt: '2000-01-01' })
  expect(pending).toMatchObject({ paidPrice: null, savedAmount: 0, boughtAt: null, priceStats: { samples: 1 } })
  const bought = await save({
    name: 'Comprado', price: 30000, paidPrice: 27000, bought: true, savedAmount: 999999,
    priceKind: 'card', priceLabel: 'Malicioso', checkWarning: 'Malicioso', priceStats: { samples: 999 },
  })
  expect(bought).toMatchObject({ paidPrice: 27000, savedAmount: 3000, priceKind: 'unknown', priceLabel: '', checkWarning: '' })
  expect(bought.boughtAt).not.toBeNull()
})

it('congela ahorro y fecha al editar compra y limpia al desmarcar', async () => {
  const pending = await save({ name: 'Transición', price: 30000, targetPrice: 28000 })
  const bought = await save({ bought: true, paidPrice: 25000 }, pending.id)
  expect(bought).toMatchObject({ paidPrice: 25000, savedAmount: 5000 })
  const edited = await save({ paidPrice: 20000, boughtAt: '2000-01-01', savedAmount: 999999, priceKind: 'card' }, pending.id)
  expect(edited).toMatchObject({ paidPrice: 20000, savedAmount: 5000, boughtAt: bought.boughtAt, priceKind: 'unknown' })
  expect(await save({ bought: false }, pending.id)).toMatchObject({ paidPrice: null, savedAmount: 0, boughtAt: null })
})

it('solo reinicia el aviso cuando cambia el objetivo', async () => {
  const item = await save({ name: 'Objetivo', price: 30000, targetPrice: 25000 })
  const db = await getDb()
  await db.query('update items set target_notified_at = now() where id = $1', [item.id])
  await save({ notes: 'sin cambios', target_notified_at: null }, item.id)
  expect((await db.query<{ notified: boolean }>('select target_notified_at is not null as notified from items where id = $1', [item.id]))[0].notified).toBe(true)
  expect(await save({ targetPrice: 26000 }, item.id)).toMatchObject({ targetPrice: 26000 })
  expect((await db.query<{ target_notified_at: unknown }>('select target_notified_at from items where id = $1', [item.id]))[0].target_notified_at).toBeNull()
})

it('valida precios opcionales y no acepta ahorro ni condición del cliente', () => {
  for (const targetPrice of ['0', -5, 'abc', '', null, undefined, Infinity, 1_000_000_000]) {
    expect(buildItem({ targetPrice, paidPrice: targetPrice, savedAmount: 999999 })).toMatchObject({
      targetPrice: null, paidPrice: null, savedAmount: 0,
    })
  }
  const data = buildItem({ targetPrice: '1234.6', priceKind: 'card', priceLabel: 'x', checkWarning: 'x' })
  expect(data.targetPrice).toBe(1235)
  expect(data).not.toHaveProperty('priceKind')
  expect(data).not.toHaveProperty('priceLabel')
  expect(data).not.toHaveProperty('checkWarning')
})
