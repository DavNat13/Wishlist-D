// server/routes/upload.ts
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { getDb } from '../db/client.js'

const MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}
const MAX_MB = 8

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, Boolean(MIME[file.mimetype])),
})

export const uploadRouter = Router()

uploadRouter.post('/upload', (req, res, next) => {
  upload.single('image')(req, res, (error: unknown) => {
    if (error) {
      const tooLarge = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
      res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'file_too_large' : 'invalid_file' })
      return
    }
    const file = req.file
    if (!file) {
      res.status(400).json({ error: 'invalid_file' })
      return
    }
    const name = `${randomUUID()}.${MIME[file.mimetype]}`
    getDb()
      .then((db) => db.query('insert into images (id, mime, data) values ($1, $2, $3)', [name, file.mimetype, file.buffer]))
      .then(() => res.json({ path: `/uploads/${name}` }))
      .catch(next)
  })
})

export const imagesRouter = Router()

imagesRouter.get('/uploads/:name', async (req, res) => {
  const db = await getDb()
  const rows = await db.query<{ mime: string; data: Uint8Array }>('select mime, data from images where id = $1', [req.params.name])
  const image = rows[0]
  if (!image) {
    res.status(404).end()
    return
  }
  res.setHeader('Content-Type', image.mime)
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.send(Buffer.from(image.data))
})
