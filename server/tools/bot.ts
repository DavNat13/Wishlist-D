// server/tools/bot.ts
import { databaseUrl } from '../config.js'
import { bootstrap, isEmpty } from '../db/bootstrap.js'
import { getDb } from '../db/client.js'
import { runTracker } from '../market/tracker.js'
import { emailEnabled, sendDigest } from '../notify/email.js'
import { sendWeekly } from '../notify/weekly.js'

if (process.env.CI && !databaseUrl) {
  console.error('Falta el secreto DATABASE_URL en GitHub (Settings → Secrets and variables → Actions).')
  process.exit(1)
}

const started = Date.now()
const db = await getDb()
if (process.env.CI && (await isEmpty(db))) {
  console.error('La base de datos está vacía. Importa tus artículos primero (ver README, "Publicar en la nube").')
  await db.close()
  process.exit(1)
}
await bootstrap(db)

console.log('Bot de precios: revisando artículos…')
const summary = await runTracker(db, undefined, (line) => console.log(`  ${line}`))
console.log(`Revisados ${summary.checked} · cambios de precio ${summary.changed} · errores ${summary.failed} · avisos nuevos ${summary.notices}${summary.warnings > 0 ? ` · avisos de fuentes ${summary.warnings}` : ''}`)

if (emailEnabled()) {
  const sent = await sendDigest(db)
  console.log(sent ? `Correo enviado con ${sent} novedades.` : 'Sin novedades para enviar por correo.')
  const weekly = await sendWeekly(db)
  console.log(weekly ? 'Resumen semanal enviado.' : 'Resumen semanal no corresponde hoy.')
} else {
  console.log('Correo desactivado (faltan SMTP_USER, SMTP_PASS o NOTIFY_EMAIL).')
}

console.log(`Listo en ${Math.round((Date.now() - started) / 1000)} s.`)
await db.close()
