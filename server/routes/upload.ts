// server/routes/upload.ts
import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { uploadsDir } from '../config.js'

const allowed = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const MAX_MB = 50

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
})

const upload = multer({
  storage,
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, allowed.has(extname(file.originalname).toLowerCase())),
})

export const uploadRouter = Router()

uploadRouter.post('/upload', (req, res) => {
  upload.single('image')(req, res, (error: unknown) => {
    if (error) {
      const tooLarge = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
      res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'file_too_large' : 'invalid_file' })
      return
    }
    if (!req.file) {
      res.status(400).json({ error: 'invalid_file' })
      return
    }
    res.json({ path: `/uploads/${req.file.filename}` })
  })
})
