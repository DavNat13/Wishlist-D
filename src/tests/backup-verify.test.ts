// src/tests/backup-verify.test.ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { recordPrice } from '../../server/db/items'
import { loadState } from '../../server/db/state'
import { readTables, writeTables } from '../../server/db/transfer'
import type { Dump } from '../../server/db/transfer'
import { seal } from '../../server/db/vault'
import { verifySealed } from '../../server/db/verify'
import { createSeed } from '../../server/store/seed'

const KEY = 'una clave de respaldo bien larga'
let source: Db
let dump: Dump

beforeAll(async () => {
  source = await openDb('memory://')
  await importState(source, createSeed())
  const first = (await loadState(source)).items[0]
  await recordPrice(source, first.id, first.price + 1000, 'Tienda', 'bot')
  dump = await readTables(source)
}, 60000)

afterAll(async () => {
  await source.close()
})

describe('verifySealed', () => {
  it('verifica un respaldo cifrado restaurándolo en memoria', async () => {
    const file = seal(dump, KEY)
    const info = await verifySealed(file, KEY)
    expect(info.items).toBe(dump.items?.length ?? 0)
    expect(info.tables).toBeGreaterThanOrEqual(8)
    expect(Number.isNaN(Date.parse(info.createdAt))).toBe(false)
  }, 60000)

  it('rechaza clave incorrecta, cabecera corrupta y archivo truncado', async () => {
    const file = seal(dump, KEY)
    await expect(verifySealed(file, 'otra clave completamente distinta')).rejects.toThrow('BACKUP_KEY')
    const corrupt = Buffer.from(file)
    corrupt.write('XXXX', 0, 'ascii')
    await expect(verifySealed(corrupt, KEY)).rejects.toThrow('respaldo')
    await expect(verifySealed(file.subarray(0, 40), KEY)).rejects.toThrow('respaldo')
    await expect(verifySealed(Buffer.from('WLD1...'), KEY)).rejects.toThrow('respaldo')
  }, 60000)

  it('rechaza un respaldo sin las tablas esperadas', async () => {
    const broken = { ...dump } as Record<string, unknown>
    delete broken.items
    await expect(verifySealed(seal(broken as Dump, KEY), KEY)).rejects.toThrow('Falta la tabla items')
  }, 60000)

  it('acepta respaldos antiguos sin push_subscriptions', async () => {
    const old = { ...dump } as Record<string, unknown>
    delete old.push_subscriptions
    const info = await verifySealed(seal(old as Dump, KEY), KEY)
    expect(info.tables).toBeGreaterThanOrEqual(7)
    const target = await openDb('memory://')
    await writeTables(target, old as Dump)
    const [count] = await target.query<{ total: number }>('select count(*)::int as total from push_subscriptions')
    expect(Number(count?.total ?? -1)).toBe(0)
    await target.close()
  }, 60000)
})
