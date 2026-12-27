// src/tests/bootstrap-isolation.test.ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { bootstrap } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'

let db: Db

beforeAll(async () => {
  db = await openDb('memory://')
  await bootstrap(db)
})

afterAll(async () => {
  await db.close()
})

describe('bootstrap en pruebas', () => {
  it('carga los datos de ejemplo sin leer data/wishlist.json local', async () => {
    const rows = await db.query<{ name: string }>('select name from items')
    const names = rows.map((row) => row.name)
    expect(names).toContain('Zapatillas running Jogflow 100')
    expect(names).not.toContain('Reloj de pulsera Casio Collection F-91 de Cuerpo Color Negro')
  })
})
