// server/index.ts
import { exec } from 'node:child_process'
import { existsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import path from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import qrcode from 'qrcode-terminal'
import { requireAuth } from './auth/session.js'
import { distDir, openBrowser, pin, port, uploadsDir } from './config.js'
import { authRouter } from './routes/auth.js'
import { exportRouter } from './routes/export.js'
import { itemsRouter } from './routes/items.js'
import { previewRouter } from './routes/preview.js'
import { settingsRouter } from './routes/settings.js'
import { stateRouter } from './routes/state.js'
import { uploadRouter } from './routes/upload.js'
import { ensureData } from './store/read.js'

const app = express()
app.set('trust proxy', 'loopback')
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use('/uploads', requireAuth, express.static(uploadsDir))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api', authRouter)
app.use('/api', requireAuth)
app.use('/api', stateRouter)
app.use('/api', itemsRouter)
app.use('/api', settingsRouter)
app.use('/api', previewRouter)
app.use('/api', exportRouter)
app.use('/api', uploadRouter)

if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next()
      return
    }
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error)
  const message = error instanceof Error ? error.message : 'server_error'
  res.status(500).json({ error: message === 'state_corrupt' ? message : 'server_error' })
})

function lanAddress(): string | null {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) return net.address
    }
  }
  return null
}

await ensureData()

app.listen(port, '0.0.0.0', () => {
  const local = `http://localhost:${port}`
  const lan = lanAddress()
  console.log(`Wishlist de David: ${local}`)
  if (lan) {
    console.log(`Desde el móvil: http://${lan}:${port}`)
    qrcode.generate(`http://${lan}:${port}`, { small: true })
  }
  if (pin === '1234') console.log('PIN por defecto: 1234 (cámbialo en .env)')
  else if (pin.length < 6) console.log('Aviso: tu PIN tiene menos de 6 dígitos. Usa uno más largo en .env (WISHLIST_PIN).')
  if (openBrowser) exec(`start "" "${local}"`)
})
