// server/auth/session.ts
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { rename, writeFile } from 'node:fs/promises'
import type { Request, RequestHandler, Response } from 'express'
import { sessionsFile } from '../config.js'

const COOKIE = 'wl_session'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

function load(): Map<string, number> {
  try {
    const raw = JSON.parse(readFileSync(sessionsFile, 'utf8')) as Record<string, number>
    return new Map(Object.entries(raw).filter(([, expires]) => expires > Date.now()))
  } catch {
    return new Map()
  }
}

const sessions = load()
let saving: Promise<void> = Promise.resolve()

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function save(): Promise<void> {
  const snapshot = JSON.stringify(Object.fromEntries(sessions))
  saving = saving.then(async () => {
    const temp = `${sessionsFile}.tmp`
    await writeFile(temp, snapshot, 'utf8')
    await rename(temp, sessionsFile)
  }).catch((error: unknown) => console.error(error))
  return saving
}

function valid(token: unknown): token is string {
  if (typeof token !== 'string' || !token) return false
  const expires = sessions.get(hash(token))
  return expires !== undefined && expires > Date.now()
}

export async function grantSession(req: Request, res: Response): Promise<void> {
  const token = randomBytes(32).toString('hex')
  for (const [key, expires] of sessions) if (expires <= Date.now()) sessions.delete(key)
  sessions.set(hash(token), Date.now() + MAX_AGE)
  await save()
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: MAX_AGE })
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const token: unknown = req.cookies?.[COOKIE]
  if (typeof token === 'string' && sessions.delete(hash(token))) await save()
  res.clearCookie(COOKIE)
}

export const requireAuth: RequestHandler = (req, res, next) => {
  if (valid(req.cookies?.[COOKIE])) {
    next()
    return
  }
  res.status(401).json({ error: 'unauthorized' })
}
