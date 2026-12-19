// server/notify/mailer.ts
import nodemailer from 'nodemailer'
import { smtp } from '../config.js'

export function emailEnabled(): boolean {
  return Boolean(smtp.user && smtp.pass && smtp.to)
}

export async function sendMail(subject: string, text: string, html: string): Promise<void> {
  const transport = nodemailer.createTransport({
    host: smtp.host, port: smtp.port, secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  })
  await transport.sendMail({ from: `Wishlist-D <${smtp.user}>`, to: smtp.to, subject, text, html })
}
