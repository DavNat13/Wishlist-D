// server/notify/email.ts
import { appUrl } from '../config.js'
import type { Db } from '../db/client.js'
import type { Notice } from '../types.js'
import { COLORS, FONT, emailButton, emailFallback, emailShell } from './emailLayout.js'
import { escape } from './format.js'
import { emailEnabled, sendMail } from './mailer.js'
import { markEmailed, pendingEmail } from './notices.js'

export { emailEnabled } from './mailer.js'

type NoticeContent = Pick<Notice, 'title' | 'body' | 'url'>

function noticeRows(notices: NoticeContent[]): string {
  return notices.map((notice, index) => {
    const divider = index === 0 ? 'none' : `1px solid ${COLORS.rule}`
    const link = notice.url
      ? `<p style="margin:10px 0 0;font-family:${FONT};font-size:13px;line-height:1.4;"><a href="${escape(notice.url)}" target="_blank" style="color:${COLORS.accent};font-weight:600;text-decoration:underline;">Ver detalle &rarr;</a></p>`
      : ''
    return `<tr><td style="padding:${index === 0 ? '0 0 16px' : '16px 0'};border-top:${divider};">
      <p style="margin:0;font-family:${FONT};font-size:15px;font-weight:600;line-height:1.45;color:${COLORS.text};">${escape(notice.title)}</p>
      <p style="margin:5px 0 0;font-family:${FONT};font-size:14px;line-height:1.55;color:${COLORS.muted};">${escape(notice.body)}</p>
      ${link}
    </td></tr>`
  }).join('')
}

export function renderDigest(notices: NoticeContent[]): { text: string; html: string } {
  const text = notices.map((notice) => `• ${notice.title}\n  ${notice.body}${notice.url ? `\n  ${notice.url}` : ''}`).join('\n\n')
  const heading = notices.length === 1 ? 'Una novedad en tu lista' : `${notices.length} novedades en tu lista`
  const content = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${noticeRows(notices)}</table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr><td>${emailButton(appUrl)}${emailFallback(appUrl)}</td></tr></table>`
  const html = emailShell({
    title: heading,
    preheader: notices.map((notice) => notice.title).join(' · ').slice(0, 140),
    eyebrow: 'Novedades',
    heading,
    intro: 'Esto es lo que cambió desde tu última revisión.',
    content,
  })
  return { text: `${text}\n\nAbrir Wishlist-D: ${appUrl}`, html }
}

export async function sendDigest(db: Db): Promise<number> {
  if (!emailEnabled()) return 0
  const notices = await pendingEmail(db)
  if (!notices.length) return 0
  const { text, html } = renderDigest(notices)
  const subject = notices.length === 1 ? notices[0].title : `${notices.length} novedades en tu Wishlist-D`
  await sendMail(subject, text, html)
  await markEmailed(db, notices.map((notice) => notice.id))
  return notices.length
}
