// src/tests/backup.test.ts
import { describe, expect, it } from 'vitest'
import { importState } from '../../server/db/bootstrap'
import { openDb } from '../../server/db/client'
import { recordPrice } from '../../server/db/items'
import { loadState } from '../../server/db/state'
import { readTables, writeTables } from '../../server/db/transfer'
import { open, seal } from '../../server/db/vault'
import { createSeed } from '../../server/store/seed'

const KEY = 'una clave de respaldo bien larga'

describe('respaldos cifrados', () => {
  it('respalda, cifra y restaura sin perder nada', async () => {
    const source = await openDb('memory://')
    await importState(source, createSeed())
    const first = (await loadState(source)).items[0]
    await recordPrice(source, first.id, first.price + 1000, 'Tienda', 'bot')
    await source.query("insert into images (id, mime, data) values ('foto.png', 'image/png', $1)", [Buffer.from([137, 80, 78, 71])])

    const file = seal(await readTables(source), KEY)
    expect(file.includes(Buffer.from(first.name))).toBe(false)

    const target = await openDb('memory://')
    await writeTables(target, open(file, KEY).dump)
    const [a, b] = await Promise.all([loadState(source), loadState(target)])
    expect(b.items.map((item) => [item.id, item.name, item.specs])).toEqual(a.items.map((item) => [item.id, item.name, item.specs]))
    const [image] = await target.query<{ data: Uint8Array }>("select data from images where id = 'foto.png'")
    expect(Buffer.from(image.data)).toEqual(Buffer.from([137, 80, 78, 71]))
    const history = await target.query('select 1 from price_history')
    expect(history.length).toBeGreaterThan(a.items.length - 1)
    await target.query("insert into notifications (kind, title) values ('info', 'después de restaurar')")
    await Promise.all([source.close(), target.close()])
  }, 60000)

  it('no abre el respaldo con otra clave', () => {
    const file = seal({ items: [] }, KEY)
    expect(() => open(file, 'otra clave equivocada!!')).toThrow('BACKUP_KEY')
  })
})
