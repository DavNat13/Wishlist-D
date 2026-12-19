// src/tests/email-design.test.ts
import { describe, expect, it } from 'vitest'
import { renderDigest } from '../../server/notify/email'
import { createSeed } from '../../server/store/seed'
import { summarizeWeekly } from '../../server/notify/weeklyData'
import { renderWeekly } from '../../server/notify/weekly'

const notice = { title: 'Oferta <script>alert(1)</script>', body: 'Bajó de $20.000 a $15.000 & sigue disponible.', url: 'https://tienda.cl/p/1?a=1&b=2' }

describe('diseño de correos', () => {
  it('el digest usa layout responsive, escapa contenido y mantiene enlace y texto plano', () => {
    const output = renderDigest([notice])
    expect(output.html).toContain('<!doctype html>')
    expect(output.html).toContain('name="viewport"')
    expect(output.html).toContain('max-width:600px')
    expect(output.html).toContain('@media (max-width: 600px)')
    expect(output.html).toContain('&lt;script&gt;')
    expect(output.html).not.toContain('<script>')
    expect(output.html).toContain('href="https://tienda.cl/p/1?a=1&amp;b=2"')
    expect(output.html).toContain('Si el botón no funciona')
    expect(output.text).toContain('Oferta <script>alert(1)</script>')
    expect(output.text).toContain('https://tienda.cl/p/1?a=1&b=2')
  })

  it('el resumen semanal usa el layout con tarjetas de cifras, secciones y CTA', () => {
    const data = createSeed()
    data.settings.monthlyBudget = 200000
    data.items = [{ ...data.items[0], name: '<b>Zapatillas</b>', targetPrice: 35000, targetDate: null }]
    const now = new Date('2026-12-17T12:00:00Z')
    const output = renderWeekly(summarizeWeekly(data, now), data, now)
    expect(output.html).toContain('name="viewport"')
    expect(output.html).toContain('max-width:600px')
    expect(output.html).toContain('@media (max-width: 600px)')
    expect(output.html).toContain('Pendientes')
    expect(output.html).toContain('Gasto del mes')
    expect(output.html).toContain('Ahorro del mes')
    expect(output.html).toContain('Presupuesto mensual')
    expect(output.html).toContain('Oportunidades')
    expect(output.html).toContain('Revisión')
    expect(output.html).toContain('Próximas fechas')
    expect(output.html).toContain('Abrir Wishlist-D')
    expect(output.html).toContain('&lt;b&gt;Zapatillas&lt;/b&gt;')
    expect(output.html).not.toContain('<b>Zapatillas</b>')
    expect(output.text).toContain('&lt;b&gt;Zapatillas&lt;/b&gt;')
    const blank = createSeed()
    blank.items = []
    expect(renderWeekly(summarizeWeekly(blank, now), blank, now).text).toContain('Sin oportunidades')
  })
})
