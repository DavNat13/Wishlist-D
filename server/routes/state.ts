// server/routes/state.ts
import { Router } from 'express'
import { getDb } from '../db/client.js'
import { loadState } from '../db/state.js'

export const stateRouter = Router()

stateRouter.get('/state', async (_req, res) => {
  res.json(await loadState(await getDb()))
})
