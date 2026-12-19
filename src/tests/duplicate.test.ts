// src/tests/duplicate.test.ts
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { State } from '../../shared/types'

process.env.DATABASE_URL = 'memory://'
const { getDb } = await import('../../server/db/client')
const { itemsRouter } = await import('../../server/routes/items')
let server: Server
let base = ''

beforeAll(async () => {
  await getDb()
  server = express().use(express.json()).use(itemsRouter).listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  server.close()
  await (await getDb()).close()
})

function create(body: Record<string, unknown>) {
  return fetch(`${base}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

it('responde 409 con el ítem existente salvo allowDuplicate', async () => {
  const created = await create({ name: 'Original', url: 'https://www.Tienda.cl/p/1/?utm_source=ig#x' })
  expect(created.status).toBe(200)
  const state = await created.json() as State
  const first = state.items.find((item) => item.name === 'Original')!

  const duplicate = await create({ name: 'Repetido', url: 'https://tienda.cl/p/1' })
  expect(duplicate.status).toBe(409)
  expect(await duplicate.json()).toEqual({ error: 'duplicate', itemId: first.id, name: 'Original' })

  const forced = await create({ name: 'Repetido', url: 'https://tienda.cl/p/1', allowDuplicate: true })
  expect(forced.status).toBe(200)
  expect((await forced.json() as State).items.filter((item) => item.name === 'Repetido')).toHaveLength(1)
})

it('permite repetir ítems sin URL', async () => {
  expect((await create({ name: 'Sin link 1' })).status).toBe(200)
  expect((await create({ name: 'Sin link 2' })).status).toBe(200)
})

it('detecta duplicados fuera de los primeros 500 sin crear categorías', async () => {
  const db = await getDb()
  await db.query(`insert into items (id, name, url)
    select gen_random_uuid(), 'Relleno', 'https://tienda.cl/filler/' || n
    from generate_series(1, 501) as n`)
  const original = await create({ name: 'Último', url: 'https://tienda.cl/last' })
  expect(original.status).toBe(200)
  const before = await db.query('select id from categories')
  const duplicate = await create({
    name: 'Repetido tardío', url: 'https://tienda.cl/last?utm_source=test',
    newCategory: { name: 'No crear', color: '#000000', icon: 'box' },
  })
  expect(duplicate.status).toBe(409)
  expect(await db.query('select id from categories')).toEqual(before)
  expect(await db.query("select id from items where name = 'Repetido tardío'")).toEqual([])
})
