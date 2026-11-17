// server/auth/session.ts
import { createHmac } from 'node:crypto'
import type { RequestHandler, Response } from 'express'
import { secret } from '../config.js'

const COOKIE = 'wl_session'

export function sessionToken(): string {
  return createHmac('sha256', secret).update('wishlist-de-david').digest('hex')
}

export function grantSession(res: Response): void {
  res.cookie(COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  })
}

export const requireAuth: RequestHandler = (req, res, next) => {
  if (req.cookies?.[COOKIE] === sessionToken()) {
    next()
    return
  }
  res.status(401).json({ error: 'unauthorized' })
}
