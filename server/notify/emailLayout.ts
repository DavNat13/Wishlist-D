// server/notify/emailLayout.ts
import { escape } from './format.js'

export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
export const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace"
export const COLORS = {
  bg: '#F5F7FB',
  surface: '#FFFFFF',
  soft: '#F7FAFD',
  border: '#E4EAF3',
  rule: '#EDF1F7',
  text: '#17263B',
  muted: '#5A6A80',
  accent: '#2F63C9',
  success: '#15803D',
}

const STYLE = `
  body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table { border-collapse: collapse; }
  img { border: 0; outline: none; text-decoration: none; }
  @media (max-width: 600px) {
    .email-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .email-header { padding-top: 22px !important; }
    .email-title { font-size: 23px !important; }
    .email-cta a { display: block !important; text-align: center !important; }
  }
`

export function emailButton(url: string, label = 'Abrir Wishlist-D'): string {
  return `<table class="email-cta" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
    <tr>
      <td bgcolor="${COLORS.accent}" style="border-radius:10px;background-color:${COLORS.accent};">
        <a href="${escape(url)}" target="_blank" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1;color:#FFFFFF;text-decoration:none;border-radius:10px;">${escape(label)}</a>
      </td>
    </tr>
  </table>`
}

export function emailFallback(url: string): string {
  return `<p style="margin:14px 0 0;font-family:${FONT};font-size:12px;line-height:1.55;color:${COLORS.muted};">Si el botón no funciona, abre este enlace:<br><a href="${escape(url)}" target="_blank" style="color:${COLORS.accent};text-decoration:underline;word-break:break-all;">${escape(url)}</a></p>`
}

export interface EmailShell {
  title: string
  preheader: string
  eyebrow: string
  heading: string
  intro?: string
  content: string
  footer?: string
}

export function emailShell(options: EmailShell): string {
  const intro = options.intro
    ? `<p style="margin:0 0 24px;font-family:${FONT};font-size:15px;line-height:1.55;color:${COLORS.muted};">${escape(options.intro)}</p>`
    : ''
  const footer = options.footer ?? 'Este correo se envía automáticamente desde tu Wishlist-D personal.'
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(options.title)}</title>
<style>${STYLE}</style>
</head>
<body style="margin:0;padding:0;width:100%;background-color:${COLORS.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escape(options.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.bg}" style="background-color:${COLORS.bg};">
<tr>
<td align="center" style="padding:24px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${COLORS.surface};border:1px solid ${COLORS.border};border-radius:16px;">
    <tr>
      <td class="email-pad email-header" style="padding:28px 32px 0 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="font-family:${FONT};font-size:15px;font-weight:700;letter-spacing:-0.01em;color:${COLORS.text};">Wishlist-D</td>
            <td align="right" style="font-family:${FONT};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${COLORS.muted};">${escape(options.eyebrow)}</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td class="email-pad" style="padding:22px 32px 30px 32px;">
        <h1 class="email-title" style="margin:0 0 10px;font-family:${FONT};font-size:25px;line-height:1.22;font-weight:700;letter-spacing:-0.02em;color:${COLORS.text};">${escape(options.heading)}</h1>
        ${intro}
        ${options.content}
      </td>
    </tr>
  </table>
</td>
</tr>
<tr>
  <td align="center" style="padding:0 24px 32px 24px;">
    <p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.5;color:${COLORS.muted};text-align:center;">${escape(footer)}</p>
  </td>
</tr>
</table>
</body>
</html>`
}
