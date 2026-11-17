// server/routes/state.ts
import { Router } from 'express'
import { readState } from '../store/read.js'

export const stateRouter = Router()

stateRouter.get('/state', async (_req, res) => {
  res.json(await readState())
})
