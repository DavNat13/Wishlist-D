// server/config.ts
import 'dotenv/config'
import path from 'node:path'

const env = process.env

export const rootDir = process.cwd()
export const dataDir = path.join(rootDir, 'data')
export const uploadsDir = path.join(dataDir, 'uploads')
export const localDbDir = path.join(dataDir, 'pglite')
export const distDir = path.join(rootDir, 'dist')
export const stateFile = path.join(dataDir, 'wishlist.json')
export const databaseUrl = env.DATABASE_URL ?? ''
export const production = env.NODE_ENV === 'production'
export const port = Number(env.PORT ?? 3001)
export const pin = env.WISHLIST_PIN ?? '1234'
export const totpSecret = (env.TOTP_SECRET ?? '').replace(/\s/g, '').toUpperCase()
export const openBrowser = env.OPEN_BROWSER === '1'
export const trustProxy = env.TRUST_PROXY ?? 'loopback'
export const appUrl = (env.APP_URL ?? `http://localhost:${port}`).replace(/\/$/, '')

export const smtp = {
  host: env.SMTP_HOST ?? 'smtp.gmail.com',
  port: Number(env.SMTP_PORT ?? 465),
  user: env.SMTP_USER ?? '',
  pass: env.SMTP_PASS ?? '',
  to: env.NOTIFY_EMAIL ?? env.SMTP_USER ?? '',
}

export const vapid = {
  get publicKey() { return env.VAPID_PUBLIC_KEY ?? '' },
  get privateKey() { return env.VAPID_PRIVATE_KEY ?? '' },
  get subject() { return env.VAPID_SUBJECT || `mailto:${env.NOTIFY_EMAIL || env.SMTP_USER || 'wishlist@localhost'}` },
}
