// server/store/read.ts
import { mkdir, readFile } from 'node:fs/promises'
import { dataDir, stateFile, uploadsDir } from '../config.js'
import { migrateState } from './migrate.js'
import { createSeed } from './seed.js'
import { writeState } from './write.js'
import type { State } from '../types.js'

export async function ensureData(): Promise<void> {
  await mkdir(dataDir, { recursive: true })
  await mkdir(uploadsDir, { recursive: true })
}

export async function readState(): Promise<State> {
  await ensureData()
  try {
    const raw = await readFile(stateFile, 'utf8')
    const parsed = JSON.parse(raw) as State
    if (!parsed.items || !parsed.settings) throw new Error('invalid state')
    const previous = parsed.version ?? 1
    const migrated = migrateState(parsed)
    if (previous < 2) await writeState(migrated)
    return migrated
  } catch {
    const seed = createSeed()
    await writeState(seed)
    return seed
  }
}

export async function mutateState(change: (state: State) => State | void): Promise<State> {
  const state = await readState()
  const result = change(state) ?? state
  await writeState(result)
  return result
}
