// server/auth/pin.ts
import { createHash, timingSafeEqual } from 'node:crypto'
import { pin } from '../config.js'

const attempts = new Map<string, { count: number; until: number }>()
const WINDOW = 10 * 60 * 1000
const LIMIT = 5
const GLOBAL = '*'
const GLOBAL_LIMIT = 20

function locked(key: string, limit: number): boolean {
  const entry = attempts.get(key)
  if (!entry) return false
  if (Date.now() > entry.until) {
    attempts.delete(key)
    return false
  }
  return entry.count >= limit
}

function bump(key: string): void {
  const entry = attempts.get(key) ?? { count: 0, until: 0 }
  entry.count += 1
  entry.until = Date.now() + WINDOW
  attempts.set(key, entry)
}

export function isLocked(ip: string): boolean {
  return locked(GLOBAL, GLOBAL_LIMIT) || locked(ip, LIMIT)
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

export function checkPin(value: string): boolean {
  return timingSafeEqual(digest(value), digest(pin))
}

export function registerFail(ip: string): void {
  if (attempts.size > 5000) attempts.clear()
  bump(ip)
  bump(GLOBAL)
}

export function clearFails(ip: string): void {
  attempts.delete(ip)
}
