// server/tools/copyDb.ts
import { databaseUrl } from '../config.js'
import { openDb } from '../db/client.js'
import { countItems, readTables, writeTables } from '../db/transfer.js'

const force = process.argv.includes('--forzar')

if (!databaseUrl) {
  console.error('Falta DATABASE_URL en .env (la cadena de conexión de Neon).')
  process.exit(1)
}

const source = await openDb('')
const target = await openDb(databaseUrl)

const existing = await countItems(target)
if (existing > 0 && !force) {
  console.error(`La base de destino ya tiene ${existing} artículos. No copio nada para no mezclar datos.`)
  console.error('Si quieres reemplazarla por completo, ejecuta: npm run db:copiar -- --forzar')
  await Promise.all([source.close(), target.close()])
  process.exit(1)
}

await writeTables(target, await readTables(source), (line) => console.log(line))
console.log('Copia terminada. Tus datos ya están en la base de la nube.')
await Promise.all([source.close(), target.close()])
