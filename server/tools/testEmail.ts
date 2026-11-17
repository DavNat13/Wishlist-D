// server/tools/testEmail.ts
import nodemailer from 'nodemailer'
import { appUrl, smtp } from '../config.js'

if (!smtp.user || !smtp.pass) {
  console.error('Faltan SMTP_USER y SMTP_PASS en tu .env.')
  process.exit(1)
}

const transport = nodemailer.createTransport({
  host: smtp.host,
  port: smtp.port,
  secure: smtp.port === 465,
  auth: { user: smtp.user, pass: smtp.pass },
})

try {
  await transport.verify()
  await transport.sendMail({
    from: `Wishlist-D <${smtp.user}>`,
    to: smtp.to,
    subject: 'Prueba de correo de Wishlist-D',
    text: `Si lees esto, los avisos por correo funcionan.\n\nAbrir Wishlist-D: ${appUrl}`,
  })
  console.log(`Correo de prueba enviado a ${smtp.to.replace(/^(.{2}).*(@.*)$/, '$1***$2')}. Revisa tu bandeja (y la carpeta de spam).`)
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error('No se pudo enviar:', message)
  if (/Invalid login|Username and Password not accepted|535/i.test(message)) {
    console.error('Gmail rechazó el acceso: usa una "contraseña de aplicación", no tu contraseña normal.')
  }
  process.exit(1)
}
