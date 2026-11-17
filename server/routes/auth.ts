// server/routes/auth.ts
import { Router } from 'express'
import { checkPin, clearFails, isLocked, registerFail } from '../auth/pin.js'
import { grantSession, revokeSession } from '../auth/session.js'

export const authRouter = Router()

authRouter.post('/auth', async (req, res) => {
  const ip = req.ip ?? 'local'
  if (isLocked(ip)) {
    res.status(429).json({ error: 'too_many_attempts' })
    return
  }
  const value = typeof req.body?.pin === 'string' ? req.body.pin : ''
  if (!checkPin(value)) {
    registerFail(ip)
    res.status(401).json({ error: 'bad_pin' })
    return
  }
  clearFails(ip)
  await grantSession(req, res)
  res.json({ ok: true })
})

authRouter.post('/logout', async (req, res) => {
  await revokeSession(req, res)
  res.json({ ok: true })
})
