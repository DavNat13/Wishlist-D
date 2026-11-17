// server/notify/email.ts
import nodemailer from 'nodemailer'
import { appUrl, smtp } from '../config.js'
import type { Db } from '../db/client.js'
import type { Notice } from '../types.js'
import { markEmailed, pendingEmail } from './notices.js'

export function emailEnabled(): boolean {
  return Boolean(smtp.user && smtp.pass && smtp.to)
}

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

function render(notices: Notice[]): { text: string; html: string } {
  const text = notices.map((notice) => `• ${notice.title}\n  ${notice.body}${notice.url ? `\n  ${notice.url}` : ''}`).join('\n\n')
  const rows = notices.map((notice) => `
    <tr><td style="padding:12px 0;border-bottom:1px solid #e5e7eb">
      <strong>${escape(notice.title)}</strong><br>
      <span style="color:#475569">${escape(notice.body)}</span>
      ${notice.url ? `<br><a href="${escape(notice.url)}">Ver oferta</a>` : ''}
    </td></tr>`).join('')
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px">
    <h2 style="margin:0 0 8px">Novedades de tu Wishlist-D</h2>
    <table style="width:100%;border-collapse:collapse">${rows}</table>
    <p style="margin-top:16px"><a href="${escape(appUrl)}">Abrir Wishlist-D</a></p></div>`
  return { text: `${text}\n\nAbrir Wishlist-D: ${appUrl}`, html }
}

export async function sendDigest(db: Db): Promise<number> {
  if (!emailEnabled()) return 0
  const notices = await pendingEmail(db)
  if (!notices.length) return 0
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  })
  const { text, html } = render(notices)
  const subject = notices.length === 1 ? notices[0].title : `${notices.length} novedades en tu Wishlist-D`
  await transport.sendMail({ from: `Wishlist-D <${smtp.user}>`, to: smtp.to, subject, text, html })
  await markEmailed(db, notices.map((notice) => notice.id))
  return notices.length
}
