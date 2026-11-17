// server/auth/session.ts
import { createHash, randomBytes } from 'node:crypto'
import type { Request, RequestHandler, Response } from 'express'
import { getDb } from '../db/client.js'

const COOKIE = 'wl_session'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

export interface SessionInfo {
  id: string
  createdAt: string
  lastSeen: string
  device: string
  ip: string
  current: boolean
}

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function tokenOf(req: Request): string | null {
  const token: unknown = req.cookies?.[COOKIE]
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : null
}

function cookieOptions(req: Request) {
  return { httpOnly: true, sameSite: 'strict' as const, secure: req.secure, path: '/' }
}

export async function grantSession(req: Request, res: Response): Promise<void> {
  const token = randomBytes(32).toString('hex')
  const db = await getDb()
  await db.query('delete from sessions where expires_at <= now()')
  await db.query(
    'insert into sessions (token_hash, expires_at, user_agent, ip) values ($1, $2, $3, $4)',
    [hash(token), new Date(Date.now() + MAX_AGE).toISOString(), String(req.headers['user-agent'] ?? '').slice(0, 300), (req.ip ?? '').slice(0, 64)],
  )
  res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: MAX_AGE })
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const token = tokenOf(req)
  if (token) {
    const db = await getDb()
    await db.query('delete from sessions where token_hash = $1', [hash(token)])
  }
  res.clearCookie(COOKIE, cookieOptions(req))
}

export async function revokeAll(req: Request, res: Response): Promise<number> {
  const db = await getDb()
  const rows = await db.query('delete from sessions returning token_hash')
  res.clearCookie(COOKIE, cookieOptions(req))
  return rows.length
}

export async function listSessions(req: Request): Promise<SessionInfo[]> {
  const db = await getDb()
  const mine = tokenOf(req)
  const rows = await db.query<{ token_hash: string; created_at: Date | string; last_seen: Date | string; user_agent: string; ip: string }>(
    'select token_hash, created_at, last_seen, user_agent, ip from sessions where expires_at > now() order by last_seen desc',
  )
  return rows.map((row) => ({
    id: row.token_hash.slice(0, 12),
    createdAt: new Date(row.created_at).toISOString(),
    lastSeen: new Date(row.last_seen).toISOString(),
    device: row.user_agent,
    ip: row.ip,
    current: mine !== null && row.token_hash === hash(mine),
  }))
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = tokenOf(req)
  if (token) {
    const db = await getDb()
    const rows = await db.query(
      `update sessions set last_seen = case when last_seen < now() - interval '5 minutes' then now() else last_seen end
       where token_hash = $1 and expires_at > now() returning 1`,
      [hash(token)],
    )
    if (rows.length) {
      next()
      return
    }
  }
  res.status(401).json({ error: 'unauthorized' })
}
