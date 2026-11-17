// server/routes/auth.ts
import { Router } from 'express'
import type { Request } from 'express'
import { describeDevice } from '../auth/device.js'
import { checkCode, checkPin, clearFails, isLocked, registerFail, totpEnabled } from '../auth/pin.js'
import { grantSession, listSessions, requireAuth, revokeAll, revokeSession } from '../auth/session.js'
import { getDb } from '../db/client.js'
import type { Db } from '../db/client.js'
import { sendDigest } from '../notify/email.js'
import { addNotice } from '../notify/notices.js'

export const authRouter = Router()

function when(): string {
  return new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Santiago' }).format(new Date())
}

function who(req: Request): string {
  return `${describeDevice(String(req.headers['user-agent'] ?? ''))} · IP ${req.ip ?? 'desconocida'} · ${when()}`
}

function alert(db: Db, kind: 'login' | 'security', title: string, body: string): void {
  addNotice(db, { itemId: null, kind, title, body }, 0)
    .then(() => sendDigest(db))
    .catch((error: unknown) => console.error(error))
}

authRouter.get('/auth/config', (_req, res) => {
  res.json({ totp: totpEnabled() })
})

authRouter.post('/auth', async (req, res) => {
  const db = await getDb()
  const ip = req.ip ?? 'local'
  if (await isLocked(db, ip)) {
    res.status(429).json({ error: 'too_many_attempts' })
    return
  }
  const value = typeof req.body?.pin === 'string' ? req.body.pin : ''
  const code = typeof req.body?.code === 'string' ? req.body.code.replace(/\s/g, '') : ''
  const okPin = checkPin(value)
  const okCode = okPin && (await checkCode(db, code))
  if (!okPin || !okCode) {
    const { locked } = await registerFail(db, ip)
    if (locked) alert(db, 'security', 'Bloqueé varios intentos fallidos de entrar', `Se bloqueó el acceso por 15 minutos. ${who(req)}`)
    res.status(401).json({ error: 'bad_credentials' })
    return
  }
  await clearFails(db, ip)
  await grantSession(req, res)
  alert(db, 'login', 'Nuevo inicio de sesión', `${who(req)}. Si no fuiste tú, cierra todas las sesiones y cambia tu clave.`)
  res.json({ ok: true })
})

authRouter.post('/logout', async (req, res) => {
  await revokeSession(req, res)
  res.json({ ok: true })
})

authRouter.get('/sessions', requireAuth, async (req, res) => {
  const sessions = await listSessions(req)
  res.json(sessions.map((session) => ({ ...session, device: describeDevice(session.device) })))
})

authRouter.post('/sessions/revoke-all', requireAuth, async (req, res) => {
  const closed = await revokeAll(req, res)
  res.json({ closed })
})
