// server/db/transfer.ts
import type { Db } from './client.js'

export const TABLES = ['settings', 'categories', 'items', 'price_history', 'offers', 'offer_history', 'notifications', 'images', 'push_subscriptions']
const JSON_COLUMNS = new Set(['specs'])
const SERIALS = ['price_history', 'offers', 'offer_history', 'notifications']

export type Row = Record<string, unknown>
export type Dump = Record<string, Row[]>

function toPlain(value: unknown): unknown {
  if (value instanceof Uint8Array) return { $bytes: Buffer.from(value).toString('base64') }
  if (value instanceof Date) return value.toISOString()
  return value
}

function fromPlain(column: string, value: unknown): unknown {
  if (value && typeof value === 'object' && '$bytes' in value) return Buffer.from(String((value as { $bytes: string }).$bytes), 'base64')
  if (value instanceof Uint8Array) return Buffer.from(value)
  if (JSON_COLUMNS.has(column) && value !== null && typeof value !== 'string') return JSON.stringify(value)
  return value
}

export async function readTables(db: Db): Promise<Dump> {
  const dump: Dump = {}
  for (const table of TABLES) {
    const rows = await db.query<Row>(`select * from ${table}`)
    dump[table] = rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, toPlain(value)])))
  }
  return dump
}

export async function countItems(db: Db): Promise<number> {
  const [row] = await db.query<{ total: number }>('select count(*)::int as total from items')
  return Number(row?.total ?? 0)
}

export async function writeTables(db: Db, dump: Dump, log: (line: string) => void = () => undefined): Promise<void> {
  await db.tx(async (tx) => {
    for (const table of [...TABLES].reverse()) await tx.query(`delete from ${table}`)
    for (const table of TABLES) {
      const rows = dump[table] ?? []
      for (const row of rows) {
        const columns = Object.keys(row)
        const marks = columns.map((column, index) => `$${index + 1}${JSON_COLUMNS.has(column) ? '::jsonb' : ''}`)
        await tx.query(
          `insert into ${table} (${columns.join(', ')}) values (${marks.join(', ')})`,
          columns.map((column) => fromPlain(column, row[column])),
        )
      }
      log(`  ${table.padEnd(14)} ${rows.length} filas`)
    }
    for (const table of SERIALS) {
      await tx.query(`select setval(pg_get_serial_sequence('${table}', 'id'), coalesce((select max(id) from ${table}), 0) + 1, false)`)
    }
  })
}
