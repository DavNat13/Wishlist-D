// server/tools/restore.ts
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { databaseUrl } from '../config.js'
import { openDb } from '../db/client.js'
import { countItems, writeTables } from '../db/transfer.js'
import { open } from '../db/vault.js'

const file = process.argv[2]
const passphrase = process.env.BACKUP_KEY ?? ''
if (!file || !passphrase) {
  console.error('Uso: npm run db:restaurar -- ruta/al/respaldo.wld   (con BACKUP_KEY en tu .env)')
  process.exit(1)
}

const { createdAt, dump } = open(readFileSync(file), passphrase)
const items = dump.items?.length ?? 0
const db = await openDb(databaseUrl)
const current = await countItems(db)
console.log(`Respaldo del ${new Date(createdAt).toLocaleString('es-CL')} con ${items} artículos.`)
console.log(`La base ${databaseUrl ? 'de la nube' : 'local'} tiene hoy ${current} artículos y se reemplazará por completo.`)

const ask = createInterface({ input: process.stdin, output: process.stdout })
const answer = (await ask.question('Escribe RESTAURAR para continuar: ')).trim()
ask.close()
if (answer !== 'RESTAURAR') {
  console.log('Cancelado. No se cambió nada.')
  await db.close()
  process.exit(0)
}

await writeTables(db, dump, (line) => console.log(line))
console.log('Restauración terminada.')
await db.close()
