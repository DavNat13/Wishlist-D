// server/db/client.ts
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { databaseUrl, localDbDir } from '../config.js'
import { migrate } from './migrations.js'

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
  tx<T>(work: (db: Db) => Promise<T>): Promise<T>
  close(): Promise<void>
}

type Runner = Pick<PGlite, 'query'>

function scopedLite(runner: Runner): Db {
  const scoped: Db = {
    query: async <T>(sql: string, params: unknown[] = []) => (await runner.query<T>(sql, params)).rows,
    tx: (next) => next(scoped),
    close: async () => undefined,
  }
  return scoped
}

function fromPglite(lite: PGlite): Db {
  return {
    query: scopedLite(lite).query,
    tx: (work) => lite.transaction((inner) => work(scopedLite(inner))),
    close: () => lite.close(),
  }
}

function fromPool(pool: pg.Pool): Db {
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows as T[],
    tx: async (work) => {
      const client = await pool.connect()
      const scoped: Db = {
        query: async <T>(sql: string, params: unknown[] = []) => (await client.query(sql, params)).rows as T[],
        tx: (next) => next(scoped),
        close: async () => undefined,
      }
      try {
        await client.query('begin')
        const result = await work(scoped)
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback')
        throw error
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}

export async function openDb(url = databaseUrl): Promise<Db> {
  let db: Db
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url)
    const connectionString = local ? url : url.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full')
    db = fromPool(new pg.Pool({ connectionString, max: 5, ssl: local ? undefined : { rejectUnauthorized: true } }))
  } else {
    db = fromPglite(new PGlite(url === 'memory://' ? undefined : localDbDir))
  }
  await migrate(db)
  return db
}

let shared: Promise<Db> | null = null

export function getDb(): Promise<Db> {
  shared ??= openDb()
  return shared
}
