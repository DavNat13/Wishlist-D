// server/auth/session.ts
import { createHash, randomBytes } from 'node:crypto'
import type { Request, RequestHandler, Response } from 'express'
import { getDb } from '../db/client.js'

const COOKIE = 'wl_session'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

async function valid(token: unknown): Promise<boolean> {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false
  const db = await getDb()
  const rows = await db.query('select 1 from sessions where token_hash = $1 and expires_at > now()', [hash(token)])
  return rows.length > 0
}

export async function grantSession(req: Request, res: Response): Promise<void> {
  const token = randomBytes(32).toString('hex')
  const db = await getDb()
  await db.query('delete from sessions where expires_at <= now()')
  await db.query('insert into sessions (token_hash, expires_at) values ($1, $2)', [hash(token), new Date(Date.now() + MAX_AGE).toISOString()])
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: MAX_AGE })
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const token: unknown = req.cookies?.[COOKIE]
  if (typeof token === 'string') {
    const db = await getDb()
    await db.query('delete from sessions where token_hash = $1', [hash(token)])
  }
  res.clearCookie(COOKIE)
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  if (await valid(req.cookies?.[COOKIE])) {
    next()
    return
  }
  res.status(401).json({ error: 'unauthorized' })
}
