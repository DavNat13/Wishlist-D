// server/auth/totp.ts
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP = 30
const DIGITS = 6

export function base32Encode(buffer: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buffer) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(text: string): Buffer {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const char of clean) {
    value = (value << 5) | ALPHABET.indexOf(char)
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function newSecret(): string {
  return base32Encode(randomBytes(20))
}

export function codeAt(secret: Buffer, step: number, digits = DIGITS): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hash = createHmac('sha1', secret).update(counter).digest()
  const offset = hash[hash.length - 1] & 15
  const binary = hash.readUInt32BE(offset) & 0x7fffffff
  return String(binary % 10 ** digits).padStart(digits, '0')
}

export function currentStep(now = Date.now()): number {
  return Math.floor(now / 1000 / STEP)
}

export function matchStep(secretBase32: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null
  const secret = base32Decode(secretBase32)
  const step = currentStep(now)
  for (const candidate of [step, step - 1, step + 1]) {
    const expected = Buffer.from(codeAt(secret, candidate))
    if (timingSafeEqual(expected, Buffer.from(code))) return candidate
  }
  return null
}

export function otpauthUrl(secretBase32: string, label = 'Wishlist-D'): string {
  const params = new URLSearchParams({ secret: secretBase32, issuer: 'Wishlist-D', algorithm: 'SHA1', digits: String(DIGITS), period: String(STEP) })
  return `otpauth://totp/${encodeURIComponent(label)}?${params}`
}
