// server/app.ts
import { existsSync } from 'node:fs'
import path from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { requireAuth } from './auth/session.js'
import { distDir, trustProxy } from './config.js'
import { sameOriginOnly, securityHeaders } from './security.js'
import { authRouter } from './routes/auth.js'
import { exportRouter } from './routes/export.js'
import { itemsRouter } from './routes/items.js'
import { marketRouter } from './routes/market.js'
import { previewRouter } from './routes/preview.js'
import { pushRouter } from './routes/push.js'
import { settingsRouter } from './routes/settings.js'
import { stateRouter } from './routes/state.js'
import { imagesRouter, uploadRouter } from './routes/upload.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy)
  app.disable('x-powered-by')
  app.use(securityHeaders)
  app.use(sameOriginOnly)
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.use('/api', authRouter)
  app.use('/uploads', requireAuth)
  app.use(imagesRouter)
  app.use('/api', requireAuth)
  app.use('/api', stateRouter)
  app.use('/api', itemsRouter)
  app.use('/api', marketRouter)
  app.use('/api', settingsRouter)
  app.use('/api', previewRouter)
  app.use('/api', exportRouter)
  app.use('/api', uploadRouter)
  app.use('/api', pushRouter)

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
    res.status(500).json({ error: 'server_error' })
  })
  return app
}
