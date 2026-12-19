// src/tests/store.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { deleteItem, getItem, insertItem, recordPrice, updateItem } from '../../server/db/items'
import { loadState, replaceCategories } from '../../server/db/state'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'
import type { State } from '../../server/types'

let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
})

afterEach(async () => {
  await db.close()
})

describe('base de datos', () => {
  it('importa los datos de ejemplo y los devuelve como antes', async () => {
    const seed = createSeed()
    await importState(db, seed)
    const state = await loadState(db)
    expect(state.items).toHaveLength(seed.items.length)
    expect(state.settings.monthlyBudget).toBe(seed.settings.monthlyBudget)
    expect(state.settings.categories.map((category) => category.id)).toContain('otros')
  })

  it('migra un JSON de la versión 1 y no duplica al reimportar', async () => {
    const legacy = {
      settings: { currency: 'CLP', monthlyBudget: 0, theme: 'dark', categories: [] },
      items: [{ id: '0f9020f5-4f69-4992-976f-4f3d800f76a6', name: 'Zapatillas trail', url: '', categoryId: 'otros', price: 50000 }],
    } as unknown as State
    await importState(db, structuredClone(legacy))
    await importState(db, structuredClone(legacy))
    const state = await loadState(db)
    expect(state.items).toHaveLength(1)
    expect(state.items[0]).toMatchObject({ productType: 'shoes', sizeSystem: 'shoe', tracking: true })
    expect(state.settings.categories.map((category) => category.name)).toContain('Calzado')
  })

  it('guarda, actualiza y borra artículos con sus especificaciones', async () => {
    await importState(db, createSeed())
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Notebook', price: 999990, specs: [{ label: 'RAM', value: '16 GB' }] }))
    await updateItem(db, id, buildItem({ ...(await getItem(db, id)), price: 899990, favorite: true }))
    expect(await getItem(db, id)).toMatchObject({ price: 899990, favorite: true, specs: [{ label: 'RAM', value: '16 GB' }] })
    expect(await deleteItem(db, id)).toBe(true)
    expect(await getItem(db, id)).toBeNull()
    expect(await getItem(db, 'no-es-uuid')).toBeNull()
  })

  it('solo guarda en el historial los precios que cambian', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Audífonos', price: 30000 }))
    expect(await recordPrice(db, id, 30000, 'Falabella', 'manual')).toBe(true)
    expect(await recordPrice(db, id, 30000, 'Falabella', 'bot')).toBe(false)
    expect(await recordPrice(db, id, 25000, 'Falabella', 'bot')).toBe(true)
    const rows = await db.query<{ price: number }>('select price from price_history where item_id = $1 order by id', [id])
    expect(rows.map((row) => row.price)).toEqual([30000, 25000])
  })

  it('calcula priceStats con las muestras recientes del historial', async () => {
    const id = crypto.randomUUID()
    await insertItem(db, id, buildItem({ name: 'Estadísticas', price: 10000 }))
    for (const price of [10000, 12000, 14000, 12000]) await recordPrice(db, id, price, 'Tienda', 'bot')
    const item = (await loadState(db)).items.find((entry) => entry.id === id)
    expect(item?.priceStats).toEqual({ min: 10000, max: 14000, avg: 12000, samples: 4, minStore: 'Tienda' })
  })

  it('no borra categorías que siguen en uso', async () => {
    await importState(db, createSeed())
    await replaceCategories(db, [{ id: 'nueva', name: 'Nueva', color: '#123456', favorite: false, order: 0 }])
    const ids = (await loadState(db)).settings.categories.map((category) => category.id)
    expect(ids).toContain('nueva')
    expect(ids).toContain('tecnologia')
  })

  it('las transacciones fallidas no dejan datos a medias', async () => {
    const id = crypto.randomUUID()
    await expect(db.tx(async (tx) => {
      await insertItem(tx, id, buildItem({ name: 'Temporal' }))
      throw new Error('falla')
    })).rejects.toThrow('falla')
    expect(await getItem(db, id)).toBeNull()
  })
})
