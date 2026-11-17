// server/index.ts
import { exec } from 'node:child_process'
import { networkInterfaces } from 'node:os'
import qrcode from 'qrcode-terminal'
import { createApp } from './app.js'
import { databaseUrl, openBrowser, pin, port, production, totpSecret } from './config.js'
import { bootstrap } from './db/bootstrap.js'
import { getDb } from './db/client.js'

function lanAddress(): string | null {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) return net.address
    }
  }
  return null
}

if (production && pin.length < 12) {
  console.error('En producción WISHLIST_PIN debe tener al menos 12 caracteres (mejor una frase con letras y números).')
  process.exit(1)
}

if (production && !totpSecret) {
  console.error('En producción falta TOTP_SECRET (segundo factor). Genéralo con: npm run 2fa')
  process.exit(1)
}

await bootstrap(await getDb())

createApp().listen(port, '0.0.0.0', () => {
  const local = `http://localhost:${port}`
  console.log(`Wishlist de David: ${local}`)
  console.log(databaseUrl ? 'Base de datos: PostgreSQL remoto' : 'Base de datos: local (data/pglite)')
  const lan = production ? null : lanAddress()
  if (lan) {
    console.log(`Desde el móvil: http://${lan}:${port}`)
    qrcode.generate(`http://${lan}:${port}`, { small: true })
  }
  if (pin === '1234') console.log('PIN por defecto: 1234 (cámbialo en .env)')
  else if (pin.length < 6) console.log('Aviso: tu PIN tiene menos de 6 dígitos. Usa uno más largo en .env (WISHLIST_PIN).')
  if (openBrowser) exec(`start "" "${local}"`)
})
