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

export function sniffImage(data: Uint8Array): string | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...data.subarray(start, end))
  if (data.length >= 8 && data[0] === 0x89 && ascii(1, 4) === 'PNG' && data[4] === 0x0d && data[5] === 0x0a && data[6] === 0x1a && data[7] === 0x0a) return 'image/png'
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 6 && ['GIF87a', 'GIF89a'].includes(ascii(0, 6))) return 'image/gif'
  if (data.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (data.length >= 12 && ascii(4, 8) === 'ftyp' && /^avi[sf]/.test(ascii(8, 12))) return 'image/avif'
  return null
}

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
    const mime = file ? sniffImage(file.buffer) : null
    if (!file || !mime || mime !== file.mimetype) {
      res.status(400).json({ error: 'invalid_file' })
      return
    }
    const name = `${randomUUID()}.${MIME[mime]}`
    getDb()
      .then((db) => db.query('insert into images (id, mime, data) values ($1, $2, $3)', [name, mime, file.buffer]))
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
