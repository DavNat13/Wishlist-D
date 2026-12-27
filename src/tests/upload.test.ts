// src/tests/upload.test.ts
import express from 'express'
import { describe, expect, it } from 'vitest'

process.env.DATABASE_URL = 'memory://'
process.env.SMTP_USER = ''

const { sniffImage, uploadRouter } = await import('../../server/routes/upload')

const bytes = (...values: number[]) => Uint8Array.from(values)
const text = (value: string) => new TextEncoder().encode(value)

describe('sniffImage', () => {
  it('reconoce los formatos permitidos por sus magic bytes', () => {
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00))).toBe('image/png')
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
    expect(sniffImage(text('GIF89a'))).toBe('image/gif')
    expect(sniffImage(text('RIFF1234WEBP'))).toBe('image/webp')
    expect(sniffImage(text('0000ftypavif'))).toBe('image/avif')
    expect(sniffImage(text('0000ftypavis'))).toBe('image/avif')
  })

  it('rechaza contenido que no es una imagen permitida', () => {
    expect(sniffImage(text('hola mundo'))).toBeNull()
    expect(sniffImage(text('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull()
    expect(sniffImage(text('RIFF1234WAVE'))).toBeNull()
    expect(sniffImage(bytes())).toBeNull()
  })
})

describe('POST /api/upload', () => {
  it('rechaza un archivo que dice ser PNG pero no lo es', async () => {
    const app = express().use('/api', uploadRouter)
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const started = app.listen(0, '127.0.0.1', () => resolve(started))
    })
    try {
      const port = (server.address() as { port: number }).port
      const form = new FormData()
      form.append('image', new Blob(['no soy una imagen'], { type: 'image/png' }), 'falsa.png')
      const response = await fetch(`http://127.0.0.1:${port}/api/upload`, { method: 'POST', body: form })
      expect(response.status).toBe(400)
      await expect(response.json()).resolves.toEqual({ error: 'invalid_file' })
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })
})
