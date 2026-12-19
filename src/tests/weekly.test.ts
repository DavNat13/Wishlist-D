// src/tests/weekly.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { createSeed } from '../../server/store/seed'
import type { Item, State } from '../../shared/types'
import { monthKey, summarizeWeekly } from '../../server/notify/weeklyData'
import { renderWeekly, sendWeekly, shouldSendWeekly } from '../../server/notify/weekly'

const mail = vi.hoisted(() => ({ enabled: false, send: vi.fn() }))
vi.mock('../../server/notify/mailer', () => ({
  emailEnabled: () => mail.enabled,
  sendMail: (...args: unknown[]) => mail.send(...args),
}))

let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
  await importState(db, createSeed())
  mail.enabled = false
  mail.send.mockReset()
})

afterEach(async () => {
  await db.close()
})

function item(partial: Partial<Item>): Item {
  return {
    id: crypto.randomUUID(), name: 'Artículo', price: 0, quantity: 1, url: '', image: '', store: '',
    categoryId: 'otros', favorite: false, bought: false, boughtAt: null, targetDate: null, notes: '',
    targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '',
    checkWarning: '', priceStats: null, sizeSystem: 'none', size: '', productType: 'other',
    specs: [], tracking: true, checkedAt: null, checkError: '', createdAt: '2026-12-01T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z', ...partial,
  }
}

function state(items: Item[]): State {
  return { ...createSeed(), items }
}

describe('shouldSendWeekly', () => {
  it('solo envía lunes en Chile y respeta 6 días desde el último envío', () => {
    const monday = new Date('2026-12-21T12:00:00Z')
    expect(shouldSendWeekly(monday, null)).toBe(true)
    expect(shouldSendWeekly(new Date('2026-12-17T12:00:00Z'), null)).toBe(false)
    expect(shouldSendWeekly(monday, new Date('2026-12-19T12:00:00Z'))).toBe(false)
    expect(shouldSendWeekly(monday, new Date('2026-12-14T12:00:00Z'))).toBe(true)
  })
})

describe('summarizeWeekly', () => {
  it('calcula pendientes, mes, oportunidades, revisión y fechas', () => {
    const now = new Date('2026-12-17T12:00:00Z')
    const data = state([
      item({ name: 'Oferta', price: 10000, quantity: 2, targetDate: '2026-12-20',
        checkWarning: 'Sin respuesta de: Multitiendas',
        bestOffer: { store: 'Tienda X', price: 9000, url: 'https://x.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null } }),
      item({ name: 'Objetivo', price: 40000, targetPrice: 45000 }),
      item({ name: 'Casi', price: 20000, bestOffer: { store: 'Y', price: 19500, url: 'https://y.cl/1', priceKind: 'normal', priceLabel: '', normalPrice: null } }),
      item({ name: 'Lejos', price: 1000, targetDate: '2026-12-30', checkError: 'fallo\nraro' }),
      item({ name: 'Comprado', price: 30000, quantity: 2, bought: true, boughtAt: '2026-12-05T12:00:00Z', savedAmount: 2000 }),
      item({ name: 'Noviembre', price: 10000, bought: true, boughtAt: '2026-11-30T12:00:00Z', savedAmount: 1000 }),
    ])
    expect(monthKey('2026-12-01T02:00:00Z', 'America/Santiago')).toBe('2026-11')
    const summary = summarizeWeekly(data, now)
    expect(summary.pendingCount).toBe(4)
    expect(summary.pendingTotal).toBe(81000)
    expect(summary.spentThisMonth).toBe(60000)
    expect(summary.savedThisMonth).toBe(4000)
    expect(summary.opportunities).toHaveLength(2)
    expect(summary.opportunities[0]).toContain('Oferta')
    expect(summary.opportunities[0]).toContain('Tienda X')
    expect(summary.reviews).toHaveLength(2)
    expect(summary.reviews.join(' ')).toContain('fallo raro')
    expect(summary.reviews.join(' ')).toContain('Multitiendas')
    expect(summary.dates).toHaveLength(1)
    expect(summary.dates[0]).toContain('2026-12-20')
  })

  it('limita cada lista a 5 elementos', () => {
    const many = Array.from({ length: 8 }, (_, index) => item({ name: `Item ${index}`, price: 10000, targetPrice: 11000 }))
    const summary = summarizeWeekly(state(many), new Date('2026-12-17T12:00:00Z'))
    expect(summary.opportunities).toHaveLength(5)
  })
})

describe('renderWeekly', () => {
  it('escapa HTML y muestra mensajes Sin en secciones vacías', () => {
    const data = state([item({ name: '<script>alert(1)</script>', price: 10000, targetPrice: 11000 })])
    const now = new Date('2026-12-17T12:00:00Z')
    const output = renderWeekly(summarizeWeekly(data, now), data, now)
    expect(output.subject).toBe('Tu resumen semanal de Wishlist-D')
    expect(output.html).toContain('&lt;script&gt;')
    expect(output.html).not.toContain('<script>')
    const empty = state([])
    const blank = renderWeekly(summarizeWeekly(empty, now), empty, now)
    expect(blank.text).toContain('Sin oportunidades')
    expect(blank.text).toContain('Sin ')
  })
})

describe('sendWeekly', () => {
  it('sin SMTP devuelve 0 y no toca last_weekly_at', async () => {
    await db.query(`update settings set last_weekly_at = '2020-01-01T00:00:00Z' where id = 1`)
    expect(await sendWeekly(db, new Date('2026-12-21T12:00:00Z'))).toBe(0)
    const [row] = await db.query<{ last_weekly_at: Date | string }>('select last_weekly_at from settings where id = 1')
    expect(new Date(row.last_weekly_at).toISOString()).toBe('2020-01-01T00:00:00.000Z')
    expect(mail.send).not.toHaveBeenCalled()
  })

  it('envía el lunes con correo activo y actualiza last_weekly_at', async () => {
    mail.enabled = true
    const now = new Date('2026-12-21T12:00:00Z')
    expect(await sendWeekly(db, now)).toBe(1)
    expect(mail.send).toHaveBeenCalledTimes(1)
    const [row] = await db.query<{ last_weekly_at: Date | string }>('select last_weekly_at from settings where id = 1')
    expect(new Date(row.last_weekly_at).toISOString()).toBe(now.toISOString())
  })
})
