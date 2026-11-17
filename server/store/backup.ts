// server/store/backup.ts
import { copyFile, mkdir, readdir, readFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { backupsDir, stateFile } from '../config.js'
import type { State } from '../types.js'

const KEEP = 48

function hourStamp(date = new Date()): string {
  return date.toISOString().slice(0, 13).replace(/:/g, '-')
}

async function listBackups(): Promise<string[]> {
  try {
    const names = await readdir(backupsDir)
    return names.filter((name) => /^wishlist-.*\.json$/.test(name)).sort().reverse()
  } catch {
    return []
  }
}

export function isState(value: unknown): value is State {
  const state = value as State | null
  return Boolean(state && Array.isArray(state.items) && state.settings && typeof state.settings === 'object')
}

export async function snapshot(): Promise<void> {
  await mkdir(backupsDir, { recursive: true })
  const target = path.join(backupsDir, `wishlist-${hourStamp()}.json`)
  const existing = await listBackups()
  if (existing.includes(path.basename(target))) return
  try {
    await copyFile(stateFile, target)
  } catch {
    return
  }
  for (const old of [path.basename(target), ...existing].slice(KEEP)) {
    await unlink(path.join(backupsDir, old)).catch(() => undefined)
  }
}

export async function latestValidBackup(): Promise<{ name: string; state: State } | null> {
  for (const name of await listBackups()) {
    try {
      const parsed: unknown = JSON.parse(await readFile(path.join(backupsDir, name), 'utf8'))
      if (isState(parsed)) return { name, state: parsed }
    } catch {
      continue
    }
  }
  return null
}

export async function quarantine(): Promise<string> {
  const target = `${stateFile.replace(/\.json$/, '')}.corrupt-${Date.now()}.json`
  await copyFile(stateFile, target)
  return target
}
