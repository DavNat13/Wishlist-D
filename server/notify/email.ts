// server/notify/email.ts
import { appUrl } from '../config.js'
import type { Db } from '../db/client.js'
import type { Notice } from '../types.js'
import { escape } from './format.js'
import { emailEnabled, sendMail } from './mailer.js'
import { markEmailed, pendingEmail } from './notices.js'

export { emailEnabled } from './mailer.js'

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
  const { text, html } = render(notices)
  const subject = notices.length === 1 ? notices[0].title : `${notices.length} novedades en tu Wishlist-D`
  await sendMail(subject, text, html)
  await markEmailed(db, notices.map((notice) => notice.id))
  return notices.length
}
