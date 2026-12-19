// server/db/verify.ts
import { openDb } from './client.js'
import { TABLES, writeTables } from './transfer.js'
import type { Dump } from './transfer.js'
import { open } from './vault.js'

export interface VerifySummary {
  items: number
  tables: number
  createdAt: string
}

export async function verifySealed(file: Buffer, passphrase: string): Promise<VerifySummary> {
  const { createdAt, dump } = open(file, passphrase)
  if (!dump || typeof dump !== 'object') throw new Error('El respaldo no contiene tablas')
  for (const table of TABLES) {
    if (table === 'push_subscriptions') continue
    if (!Array.isArray(dump[table])) throw new Error(`Falta la tabla ${table} en el respaldo`)
  }
  const db = await openDb('memory://')
  try {
    await writeTables(db, dump)
    const [row] = await db.query<{ total: number }>('select count(*)::int as total from items')
    const items = Number(row?.total ?? 0)
    const expected = (dump.items as Dump['items']).length
    if (items !== expected) throw new Error(`Se esperaban ${expected} artículos y se restauraron ${items}`)
    return { items, tables: Object.keys(dump).length, createdAt }
  } finally {
    await db.close()
  }
}
