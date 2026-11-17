// server/store/write.ts
import { rename, writeFile } from 'node:fs/promises'
import { stateFile } from '../config.js'
import type { State } from '../types.js'
import { snapshot } from './backup.js'

export async function persist(state: State): Promise<void> {
  await snapshot()
  const temp = `${stateFile}.tmp`
  await writeFile(temp, JSON.stringify(state, null, 2), 'utf8')
  await rename(temp, stateFile)
}
