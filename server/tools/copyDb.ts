// server/tools/copyDb.ts
import { databaseUrl } from '../config.js'
import { openDb } from '../db/client.js'
import type { Db } from '../db/client.js'

const TABLES = ['settings', 'categories', 'items', 'price_history', 'offers', 'notifications', 'images']
const JSON_COLUMNS = new Set(['specs'])
const SERIALS = ['price_history', 'offers', 'notifications']
const force = process.argv.includes('--forzar')

if (!databaseUrl) {
  console.error('Falta DATABASE_URL en .env (la cadena de conexión de Neon).')
  process.exit(1)
}

function prepare(column: string, value: unknown): unknown {
  if (value instanceof Uint8Array) return Buffer.from(value)
  if (JSON_COLUMNS.has(column) && value !== null && typeof value !== 'string') return JSON.stringify(value)
  return value
}

async function count(db: Db, table: string): Promise<number> {
  const [row] = await db.query<{ total: number }>(`select count(*)::int as total from ${table}`)
  return Number(row?.total ?? 0)
}

const source = await openDb('')
const target = await openDb(databaseUrl)

const existing = await count(target, 'items')
if (existing > 0 && !force) {
  console.error(`La base de destino ya tiene ${existing} artículos. No copio nada para no mezclar datos.`)
  console.error('Si quieres reemplazarla por completo, ejecuta: npm run db:copiar -- --forzar')
  await Promise.all([source.close(), target.close()])
  process.exit(1)
}

await target.tx(async (tx) => {
  for (const table of [...TABLES].reverse()) await tx.query(`delete from ${table}`)
  for (const table of TABLES) {
    const rows = await source.query<Record<string, unknown>>(`select * from ${table}`)
    for (const row of rows) {
      const columns = Object.keys(row)
      const marks = columns.map((column, index) => `$${index + 1}${JSON_COLUMNS.has(column) ? '::jsonb' : ''}`)
      await tx.query(
        `insert into ${table} (${columns.join(', ')}) values (${marks.join(', ')})`,
        columns.map((column) => prepare(column, row[column])),
      )
    }
    console.log(`  ${table.padEnd(14)} ${rows.length} filas`)
  }
  for (const table of SERIALS) {
    await tx.query(`select setval(pg_get_serial_sequence('${table}', 'id'), coalesce((select max(id) from ${table}), 0) + 1, false)`)
  }
})

for (const table of TABLES) {
  const [a, b] = await Promise.all([count(source, table), count(target, table)])
  if (a !== b) console.error(`Diferencia en ${table}: local ${a}, nube ${b}`)
}
console.log('Copia terminada. Tus datos ya están en la base de la nube.')
await Promise.all([source.close(), target.close()])
