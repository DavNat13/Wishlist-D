// server/market/refreshAll.ts
import type { Db } from '../db/client.js'
import { sendDigest } from '../notify/email.js'
import { runTracker } from './tracker.js'
import type { RunSummary } from './tracker.js'

export interface RefreshStatus {
  running: boolean
  done: number
  total: number
  startedAt: string | null
  finishedAt: string | null
  summary: RunSummary | null
  error: string
}

const status: RefreshStatus = { running: false, done: 0, total: 0, startedAt: null, finishedAt: null, summary: null, error: '' }

export function refreshStatus(): RefreshStatus {
  return { ...status }
}

export function startRefreshAll(db: Db): boolean {
  if (status.running) return false
  Object.assign(status, { running: true, done: 0, total: 0, startedAt: new Date().toISOString(), finishedAt: null, summary: null, error: '' })
  runTracker(db, undefined, () => undefined, (done, total) => {
    status.done = done
    status.total = total
  })
    .then(async (summary) => {
      status.summary = summary
      await sendDigest(db).catch((error: unknown) => console.error(error))
    })
    .catch((error: unknown) => {
      status.error = error instanceof Error ? error.message : 'error'
    })
    .finally(() => {
      status.running = false
      status.finishedAt = new Date().toISOString()
    })
  return true
}
