// server/tools/verifyBackup.ts
import { readFileSync } from 'node:fs'
import { verifySealed } from '../db/verify.js'

const file = process.argv[2]
const passphrase = process.env.BACKUP_KEY ?? ''
if (!file || !passphrase) {
  console.error('Uso: npm run db:verificar -- ruta/al/respaldo.wld   (con BACKUP_KEY en el entorno)')
  process.exit(1)
}
try {
  const info = await verifySealed(readFileSync(file), passphrase)
  console.log(`Respaldo verificado: ${info.items} artículos · ${info.tables} tablas · creado ${info.createdAt}`)
} catch (error) {
  console.error(`Respaldo inválido: ${error instanceof Error ? error.message : 'error'}`)
  process.exit(1)
}
