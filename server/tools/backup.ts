// server/tools/backup.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { databaseUrl } from '../config.js'
import { openDb } from '../db/client.js'
import { readTables } from '../db/transfer.js'
import { seal } from '../db/vault.js'

const passphrase = process.env.BACKUP_KEY ?? ''
if (!passphrase) {
  console.error('Falta BACKUP_KEY (la clave para cifrar los respaldos) en .env o en los secretos de GitHub.')
  process.exit(1)
}

const db = await openDb(databaseUrl)
const dump = await readTables(db)
await db.close()

const dir = path.resolve(process.argv[2] ?? 'respaldos')
mkdirSync(dir, { recursive: true })
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
const file = path.join(dir, `wishlist-d-${stamp}.wld`)
writeFileSync(file, seal(dump, passphrase))

const summary = Object.entries(dump).map(([table, rows]) => `${table} ${rows.length}`).join(' · ')
console.log(`Respaldo cifrado creado: ${file}`)
console.log(summary)
