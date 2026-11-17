// server/store/write.ts
import { rename, writeFile } from 'node:fs/promises'
import { stateFile } from '../config.js'
import type { State } from '../types.js'

let queue: Promise<unknown> = Promise.resolve()

export function writeState(state: State): Promise<void> {
  queue = queue.then(async () => {
    const temp = `${stateFile}.tmp`
    await writeFile(temp, JSON.stringify(state, null, 2), 'utf8')
    await rename(temp, stateFile)
  })
  return queue as Promise<void>
}
