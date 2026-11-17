// server/auth/pin.ts
import { createHash, timingSafeEqual } from 'node:crypto'
import { pin, totpSecret } from '../config.js'
import type { Db } from '../db/client.js'
import { matchStep } from './totp.js'

const WINDOW_MINUTES = 15
const LIMIT = 5
const GLOBAL = '*'
const GLOBAL_LIMIT = 20

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

export function checkPin(value: string): boolean {
  return timingSafeEqual(digest(value), digest(pin))
}

export function totpEnabled(): boolean {
  return Boolean(totpSecret)
}

export async function checkCode(db: Db, code: string): Promise<boolean> {
  if (!totpSecret) return true
  const step = matchStep(totpSecret, code)
  if (step === null) return false
  const rows = await db.query(
    `insert into auth_state (id, last_totp_step) values (1, $1)
     on conflict (id) do update set last_totp_step = excluded.last_totp_step
     where auth_state.last_totp_step < excluded.last_totp_step
     returning last_totp_step`,
    [step],
  )
  return rows.length > 0
}

async function count(db: Db, key: string): Promise<number> {
  const rows = await db.query<{ count: number }>('select count from login_attempts where key = $1 and until > now()', [key])
  return Number(rows[0]?.count ?? 0)
}

export async function isLocked(db: Db, ip: string): Promise<boolean> {
  const [mine, all] = await Promise.all([count(db, ip), count(db, GLOBAL)])
  return mine >= LIMIT || all >= GLOBAL_LIMIT
}

async function bump(db: Db, key: string): Promise<number> {
  const rows = await db.query<{ count: number }>(
    `insert into login_attempts (key, count, until) values ($1, 1, now() + ($2 || ' minutes')::interval)
     on conflict (key) do update set
       count = case when login_attempts.until > now() then login_attempts.count + 1 else 1 end,
       until = now() + ($2 || ' minutes')::interval
     returning count`,
    [key.slice(0, 64), String(WINDOW_MINUTES)],
  )
  return Number(rows[0]?.count ?? 0)
}

export async function registerFail(db: Db, ip: string): Promise<{ mine: number; locked: boolean }> {
  await db.query('delete from login_attempts where until < now() - interval \'1 day\'')
  const [mine, all] = await Promise.all([bump(db, ip), bump(db, GLOBAL)])
  return { mine, locked: mine === LIMIT || all === GLOBAL_LIMIT }
}

export async function clearFails(db: Db, ip: string): Promise<void> {
  await db.query('delete from login_attempts where key = $1', [ip])
}
