// server/store/read.ts
import { mkdir, readFile } from 'node:fs/promises'
import { dataDir, stateFile, uploadsDir } from '../config.js'
import type { State } from '../types.js'
import { isState, latestValidBackup, quarantine } from './backup.js'
import { withLock } from './lock.js'
import { migrateState } from './migrate.js'
import { createSeed } from './seed.js'
import { persist } from './write.js'

export async function ensureData(): Promise<void> {
  await mkdir(dataDir, { recursive: true })
  await mkdir(uploadsDir, { recursive: true })
}

async function recover(): Promise<State> {
  const copy = await quarantine()
  const backup = await latestValidBackup()
  if (!backup) {
    console.error(`wishlist.json está dañado. Guardé una copia en ${copy} y no hay respaldo válido.`)
    throw new Error('state_corrupt')
  }
  console.error(`wishlist.json estaba dañado (copia en ${copy}). Restaurado desde ${backup.name}.`)
  const restored = migrateState(backup.state)
  await persist(restored)
  return restored
}

async function loadState(): Promise<State> {
  await ensureData()
  let raw: string
  try {
    raw = await readFile(stateFile, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    const seed = createSeed()
    await persist(seed)
    return seed
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return recover()
  }
  if (!isState(parsed)) return recover()
  const previous = parsed.version ?? 1
  const migrated = migrateState(parsed)
  if (previous < migrated.version) await persist(migrated)
  return migrated
}

export function readState(): Promise<State> {
  return withLock(loadState)
}

export function mutateState(change: (state: State) => State | void): Promise<State> {
  return withLock(async () => {
    const state = await loadState()
    const result = change(state) ?? state
    await persist(result)
    return result
  })
}
