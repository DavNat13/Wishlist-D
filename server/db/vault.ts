// server/db/vault.ts
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { Dump } from './transfer.js'

const MAGIC = Buffer.from('WLD1')

function key(passphrase: string, salt: Buffer): Buffer {
  if (passphrase.length < 16) throw new Error('BACKUP_KEY debe tener al menos 16 caracteres')
  return scryptSync(passphrase, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
}

export function seal(dump: Dump, passphrase: string): Buffer {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(passphrase, salt), iv)
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify({ version: 1, createdAt: new Date().toISOString(), dump }))), cipher.final()])
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body])
}

export function open(file: Buffer, passphrase: string): { createdAt: string; dump: Dump } {
  if (file.length < 49 || !file.subarray(0, 4).equals(MAGIC)) throw new Error('El archivo no es un respaldo de Wishlist-D')
  const salt = file.subarray(4, 20)
  const iv = file.subarray(20, 32)
  const tag = file.subarray(32, 48)
  const decipher = createDecipheriv('aes-256-gcm', key(passphrase, salt), iv)
  decipher.setAuthTag(tag)
  try {
    const plain = Buffer.concat([decipher.update(file.subarray(48)), decipher.final()])
    return JSON.parse(gunzipSync(plain).toString('utf8')) as { createdAt: string; dump: Dump }
  } catch {
    throw new Error('No se pudo abrir el respaldo: la clave BACKUP_KEY no es la correcta o el archivo está dañado')
  }
}
