// server/config.ts
import 'dotenv/config'
import path from 'node:path'

export const rootDir = process.cwd()
export const dataDir = path.join(rootDir, 'data')
export const uploadsDir = path.join(dataDir, 'uploads')
export const backupsDir = path.join(dataDir, 'backups')
export const distDir = path.join(rootDir, 'dist')
export const stateFile = path.join(dataDir, 'wishlist.json')
export const sessionsFile = path.join(dataDir, 'sessions.json')
export const port = Number(process.env.PORT ?? 3001)
export const pin = process.env.WISHLIST_PIN ?? '1234'
export const openBrowser = process.env.OPEN_BROWSER === '1'
