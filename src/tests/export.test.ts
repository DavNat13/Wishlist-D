// src/tests/export.test.ts
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { State } from '../../shared/types'

process.env.DATABASE_URL = 'memory://'
const { getDb } = await import('../../server/db/client')
const { itemsRouter } = await import('../../server/routes/items')
const { exportRouter } = await import('../../server/routes/export')
let server: Server
let base: string

beforeAll(async () => {
  await getDb()
  server = express().use(express.json()).use(itemsRouter).use(exportRouter).listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(async () => {
  server.close()
  await (await getDb()).close()
})

async function save(body: Record<string, unknown>, id?: string): Promise<State> {
  const response = await fetch(`${base}/items${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  expect(response.status).toBe(200)
  return response.json() as Promise<State>
}

it('exporta precio objetivo, precio pagado y ahorro', async () => {
  const created = await save({ name: 'Exportable', price: 30000, targetPrice: 25000 })
  const id = created.items.find((item) => item.name === 'Exportable')!.id
  const bought = await save({ bought: true, paidPrice: 27000 }, id)
  expect(bought.items.find((item) => item.id === id)?.savedAmount).toBe(3000)
  const response = await fetch(`${base}/export.csv`)
  expect(response.status).toBe(200)
  const text = await response.text()
  expect(text).toContain('notas;precio_objetivo;precio_pagado;ahorro')
  expect(text).toContain('"25000";"27000";"3000"')
})
