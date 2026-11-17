// server/auth/pin.ts
import { timingSafeEqual } from 'node:crypto'
import { pin } from '../config.js'

const attempts = new Map<string, { count: number; until: number }>()
const WINDOW = 10 * 60 * 1000
const LIMIT = 5

export function isLocked(ip: string): boolean {
  const entry = attempts.get(ip)
  if (!entry) return false
  if (Date.now() > entry.until) {
    attempts.delete(ip)
    return false
  }
  return entry.count >= LIMIT
}

export function checkPin(value: string): boolean {
  if (value.length !== pin.length) return false
  const a = Buffer.from(value)
  const b = Buffer.from(pin)
  return timingSafeEqual(a, b)
}

export function registerFail(ip: string): void {
  const entry = attempts.get(ip) ?? { count: 0, until: 0 }
  entry.count += 1
  entry.until = Date.now() + WINDOW
  attempts.set(ip, entry)
}
