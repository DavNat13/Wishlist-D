// server/db/bootstrap.ts
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { stateFile, uploadsDir } from '../config.js'
import { buildItem } from '../routes/itemFields.js'
import { isState, migrateState } from '../store/migrate.js'
import { createSeed } from '../store/seed.js'
import type { State } from '../types.js'
import type { Db } from './client.js'
import { insertItem, recordPrice } from './items.js'
import { insertCategory } from './state.js'

export async function isEmpty(db: Db): Promise<boolean> {
  const rows = await db.query('select 1 from settings where id = 1')
  return rows.length === 0
}

export async function importState(db: Db, source: State): Promise<number> {
  const state = migrateState(source)
  await db.tx(async (tx) => {
    await tx.query(
      `insert into settings (id, monthly_budget, theme) values (1, $1, $2)
       on conflict (id) do update set monthly_budget = excluded.monthly_budget, theme = excluded.theme`,
      [state.settings.monthlyBudget, state.settings.theme],
    )
    for (const category of state.settings.categories) await insertCategory(tx, category)
    for (const raw of state.items) {
      const exists = await tx.query('select 1 from items where id = $1', [raw.id])
      if (exists.length) continue
      const data = buildItem(raw as unknown as Record<string, unknown>)
      await insertItem(tx, raw.id, data, raw.createdAt, raw.updatedAt)
      await recordPrice(tx, raw.id, data.price, data.store, 'importado')
      await importImage(tx, data.image)
    }
  })
  return state.items.length
}

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }

async function importImage(db: Db, image: string): Promise<void> {
  const name = /^\/uploads\/([\w-]+\.(\w+))$/.exec(image)
  const mime = name ? MIME[name[2].toLowerCase()] : undefined
  if (!name || !mime) return
  try {
    const data = await readFile(path.join(uploadsDir, name[1]))
    await db.query('insert into images (id, mime, data) values ($1, $2, $3) on conflict (id) do nothing', [name[1], mime, data])
  } catch {
    return
  }
}

async function readLegacy(): Promise<State | null> {
  try {
    const parsed: unknown = JSON.parse(await readFile(stateFile, 'utf8'))
    return isState(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function bootstrap(db: Db): Promise<void> {
  if (!(await isEmpty(db))) return
  const legacy = process.env.NODE_ENV === 'test' ? null : await readLegacy()
  if (legacy) {
    const count = await importState(db, legacy)
    console.log(`Importé ${count} artículos desde data/wishlist.json a la base de datos.`)
    return
  }
  await importState(db, createSeed())
  console.log('Base de datos nueva: cargué artículos de ejemplo.')
}
