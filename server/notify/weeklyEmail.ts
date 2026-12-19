// server/notify/weeklyEmail.ts
import { appUrl } from '../config.js'
import type { State } from '../types.js'
import { COLORS, FONT, MONO, emailButton, emailFallback, emailShell } from './emailLayout.js'
import { escape, money } from './format.js'
import type { WeeklySummary } from './weeklyData.js'

function longDate(now: Date): string {
  return new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', day: 'numeric', month: 'long', year: 'numeric' }).format(now)
}

function statRow(label: string, value: string, last: boolean, good: boolean): string {
  const border = last ? '' : `border-bottom:1px solid ${COLORS.border};`
  return `<tr>
    <td style="padding:11px 0;${border}font-family:${FONT};font-size:13px;line-height:1.4;color:${COLORS.muted};">${escape(label)}</td>
    <td align="right" style="padding:11px 0 11px 12px;${border}font-family:${MONO};font-size:16px;font-weight:700;line-height:1.4;color:${good ? COLORS.success : COLORS.text};white-space:nowrap;">${escape(value)}</td>
  </tr>`
}

function statsCard(summary: WeeklySummary, state: State): string {
  const rows: Array<{ label: string; value: string; good?: boolean }> = [
    { label: 'Pendientes', value: `${summary.pendingCount} · ${money(summary.pendingTotal)}` },
    { label: 'Gasto del mes', value: money(summary.spentThisMonth) },
    { label: 'Ahorro del mes', value: money(summary.savedThisMonth), good: summary.savedThisMonth > 0 },
  ]
  if (state.settings.monthlyBudget > 0) rows.push({ label: 'Presupuesto mensual', value: money(state.settings.monthlyBudget) })
  const html = rows.map((row, index) => statRow(row.label, row.value, index === rows.length - 1, Boolean(row.good))).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.soft};border:1px solid ${COLORS.border};border-radius:12px;">
    <tr><td style="padding:6px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${html}</table></td></tr>
  </table>`
}

function listSection(title: string, items: string[], empty: string): string {
  const entries = items.length ? items : [empty]
  const rows = entries.map((entry, index) => {
    const last = index === entries.length - 1
    const border = last ? '' : `border-bottom:1px solid ${COLORS.rule};`
    return `<tr><td style="padding:10px 0;${border}font-family:${FONT};font-size:14px;line-height:1.55;color:${items.length ? COLORS.text : COLORS.muted};">${escape(entry)}</td></tr>`
  }).join('')
  return `<tr><td style="padding-top:24px;">
    <h2 style="margin:0 0 4px;font-family:${FONT};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${COLORS.muted};">${escape(title)}</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>
  </td></tr>`
}

export function renderWeeklyHtml(summary: WeeklySummary, state: State, now: Date): string {
  const date = longDate(now)
  const groups = [
    { title: 'Oportunidades', empty: 'Sin oportunidades esta semana.', items: summary.opportunities },
    { title: 'Revisión', empty: 'Sin observaciones de revisión.', items: summary.reviews },
    { title: 'Próximas fechas', empty: 'Sin fechas próximas.', items: summary.dates },
  ]
  const content = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td>${statsCard(summary, state)}</td></tr>
    ${groups.map((group) => listSection(group.title, group.items, group.empty)).join('')}
    <tr><td style="padding-top:28px;">${emailButton(appUrl)}${emailFallback(appUrl)}</td></tr>
  </table>`
  return emailShell({
    title: 'Tu resumen semanal de Wishlist-D',
    preheader: `Semana del ${date}: ${summary.pendingCount} pendientes y ${summary.opportunities.length} oportunidades.`,
    eyebrow: 'Resumen semanal',
    heading: 'Tu semana en Wishlist-D',
    intro: `Semana del ${date}. Un vistazo a tu lista, tu presupuesto y las fechas que vienen.`,
    content,
  })
}
