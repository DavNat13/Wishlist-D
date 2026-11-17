// server/tools/setup2fa.ts
import { exec } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { matchStep, newSecret, otpauthUrl } from '../auth/totp.js'

interface QR { addData(text: string): void; make(): void; getModuleCount(): number; isDark(row: number, col: number): boolean }
const require = createRequire(import.meta.url)
const QRCode = require('qrcode-terminal/vendor/QRCode') as new (type: number, level: number) => QR
const LEVEL = require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel') as { M: number }

function svgFor(text: string): string {
  const qr = new QRCode(-1, LEVEL.M)
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  const cells: string[] = []
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) if (qr.isDark(row, col)) cells.push(`M${col + 4},${row + 4}h1v1h-1z`)
  }
  const box = size + 8
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="320" height="320" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${cells.join('')}" fill="#000"/></svg>`
}

function page(secret: string): string {
  const grouped = secret.replace(/(.{4})/g, '$1 ').trim()
  return `<!doctype html><meta charset="utf-8"><title>Segundo factor</title><body style="font-family:system-ui;background:#fff;color:#111;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center;max-width:420px;padding:24px"><h1 style="font-size:20px">Escanea con Google Authenticator</h1>${svgFor(otpauthUrl(secret, 'Wishlist-D'))}<p>¿No lo lee? En la app toca <b>+</b> → <b>Ingresar clave de configuración</b>:<br>Nombre: <b>Wishlist-D</b> · Tipo: <b>Basada en tiempo</b><br>Clave: <code style="font-size:18px">${grouped}</code></p><p style="color:#666">Esta página se borra sola al terminar.</p></div></body>`
}

function saveToEnv(secret: string): void {
  const file = path.join(process.cwd(), '.env')
  const current = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const lines = current.split(/\r?\n/).filter((line) => line && !line.startsWith('TOTP_SECRET='))
  writeFileSync(file, `${[...lines, `TOTP_SECRET=${secret}`].join('\n')}\n`)
}

const secret = newSecret()
const file = path.join(tmpdir(), `wishlist-2fa-${Date.now()}.html`)
writeFileSync(file, page(secret))
exec(process.platform === 'win32' ? `start "" "${file}"` : `open "${file}" || xdg-open "${file}"`)
console.log('\nSe abrió una página con el código QR en tu navegador.')
console.log('Escanéalo con Google Authenticator (o agrega la clave a mano como dice la página).\n')

const ask = createInterface({ input: process.stdin, output: process.stdout })
try {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const code = (await ask.question('Escribe el código de 6 dígitos que muestra tu app: ')).replace(/\s/g, '')
    if (matchStep(secret, code) !== null) {
      saveToEnv(secret)
      console.log('\nCódigo correcto. Guardé TOTP_SECRET en tu .env.')
      console.log('Cuando publiquemos en Render, copia ese mismo valor desde el .env (sin pegarlo en ningún chat).\n')
      process.exitCode = 0
      break
    }
    console.log(attempt < 3 ? 'Ese código no coincide. Espera a que cambie y prueba otra vez.\n' : '\nNo coincidió. No guardé nada; vuelve a ejecutar npm run 2fa.\n')
    process.exitCode = 1
  }
} finally {
  ask.close()
  setTimeout(() => {
    try {
      unlinkSync(file)
    } catch {
      return
    }
  }, 3000)
}
