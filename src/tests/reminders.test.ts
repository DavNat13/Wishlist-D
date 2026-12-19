// src/tests/reminders.test.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import type { Db } from '../../server/db/client'
import { insertItem } from '../../server/db/items'
import { listNotices, pendingEmail, addNotice } from '../../server/notify/notices'
import { daysLeft, notifyDates, todayInSantiago } from '../../server/notify/reminders'
import { buildItem } from '../../server/routes/itemFields'
import { createSeed } from '../../server/store/seed'

let db: Db

beforeEach(async () => {
  db = await openDb('memory://')
  await importState(db, createSeed())
})

afterEach(async () => {
  await db.close()
})

async function makeItem(name: string, targetDate: string, bought = false): Promise<string> {
  const id = crypto.randomUUID()
  await insertItem(db, id, buildItem({
    name, price: 10000, targetDate, bought, url: `https://tienda.cl/${id}`,
  }))
  return id
}

describe('fechas objetivo', () => {
  it('calcula días restantes entre fechas y cruza meses y años', () => {
    expect(daysLeft('2026-12-31', '2026-12-24')).toBe(7)
    expect(daysLeft('2027-01-02', '2026-12-31')).toBe(2)
    expect(daysLeft('2026-11-30', '2026-12-01')).toBe(-1)
    expect(daysLeft('2026-12', '2026-12-01')).toBeNaN()
    expect(daysLeft('', '2026-12-01')).toBeNaN()
  })

  it('usa la zona horaria de Santiago', () => {
    expect(todayInSantiago(new Date('2026-12-18T02:30:00Z'))).toBe('2026-12-17')
    expect(todayInSantiago(new Date('2026-12-18T04:00:00Z'))).toBe('2026-12-18')
  })

  it('crea avisos a 7 días y hoy, sin duplicar, excluyendo comprados y lejanos', async () => {
    const now = new Date('2026-12-17T12:00:00Z')
    const soon = await makeItem('Aviso siete', '2026-12-24')
    const today = await makeItem('Aviso hoy', '2026-12-17')
    const bought = await makeItem('Comprado', '2026-12-24', true)
    await makeItem('Lejano', '2027-01-06')
    expect(await notifyDates(db, now)).toBe(2)
    expect(await notifyDates(db, now)).toBe(0)
    const notices = (await listNotices(db)).notices.filter((notice) => notice.kind === 'date_soon')
    expect(notices).toHaveLength(2)
    expect(notices.find((notice) => notice.itemId === soon)?.title).toContain('fecha objetivo 2026-12-24')
    expect(notices.find((notice) => notice.itemId === today)?.title).toContain('Hoy vence')
    expect(notices.some((notice) => notice.itemId === bought)).toBe(false)
  })

  it('pendingEmail incluye target_hit y date_soon', async () => {
    await addNotice(db, { itemId: null, kind: 'target_hit', title: 'Objetivo', body: '' })
    await addNotice(db, { itemId: null, kind: 'date_soon', title: 'Fecha', body: '' })
    const kinds = (await pendingEmail(db)).map((notice) => notice.kind)
    expect(kinds).toEqual(expect.arrayContaining(['target_hit', 'date_soon']))
  })
})
