// server/security.ts
import type { RequestHandler } from 'express'
import { production } from './config.js'

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP)
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  if (production) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  next()
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

export const sameOriginOnly: RequestHandler = (req, res, next) => {
  if (SAFE.has(req.method)) {
    next()
    return
  }
  const site = req.headers['sec-fetch-site']
  const origin = req.headers.origin
  const host = req.headers.host
  const crossSite = typeof site === 'string' && site !== 'same-origin' && site !== 'none'
  let foreignOrigin = false
  if (origin) {
    try {
      foreignOrigin = new URL(origin).host !== host
    } catch {
      foreignOrigin = true
    }
  }
  if (crossSite || foreignOrigin) {
    res.status(403).json({ error: 'cross_site_blocked' })
    return
  }
  next()
}
