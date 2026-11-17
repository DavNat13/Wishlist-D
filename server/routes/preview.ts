// server/routes/preview.ts
import { Router } from 'express'
import { extractPreview } from '../extractor/index.js'

export const previewRouter = Router()

previewRouter.post('/preview', async (req, res) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
  if (!/^https?:\/\//i.test(url)) {
    res.status(400).json({ error: 'invalid_url' })
    return
  }
  try {
    res.json(await extractPreview(url))
  } catch (error) {
    res.status(422).json({ error: error instanceof Error ? error.message : 'preview_failed' })
  }
})
