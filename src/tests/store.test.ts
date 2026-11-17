// src/tests/store.test.ts
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const root = mkdtempSync(path.join(tmpdir(), 'wishlist-test-'))
const dataDir = path.join(root, 'data')
const stateFile = path.join(dataDir, 'wishlist.json')
const backupsDir = path.join(dataDir, 'backups')

vi.mock('../../server/config', () => ({
  dataDir,
  stateFile,
  backupsDir,
  uploadsDir: path.join(dataDir, 'uploads'),
}))

const { mutateState, readState } = await import('../../server/store/read')

function silence() {
  return vi.spyOn(console, 'error').mockImplementation(() => undefined)
}

describe('store', () => {
  beforeEach(() => rmSync(dataDir, { recursive: true, force: true }))
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('crea datos de ejemplo solo si el archivo no existe', async () => {
    const state = await readState()
    expect(state.items.length).toBeGreaterThan(0)
    expect(JSON.parse(readFileSync(stateFile, 'utf8')).version).toBe(2)
  })

  it('no pierde cambios hechos en paralelo', async () => {
    const { items } = await readState()
    await Promise.all(items.map((item) => mutateState((state) => {
      const target = state.items.find((entry) => entry.id === item.id)
      if (target) target.notes = 'tocado'
    })))
    const after = await readState()
    expect(after.items.every((item) => item.notes === 'tocado')).toBe(true)
  })

  it('restaura desde el respaldo si el JSON se daña', async () => {
    const before = await readState()
    await mutateState((state) => {
      state.settings.monthlyBudget = 9999
    })
    expect(readdirSync(backupsDir)).toHaveLength(1)
    writeFileSync(stateFile, '{ roto')
    const spy = silence()
    const state = await readState()
    spy.mockRestore()
    expect(state.settings.monthlyBudget).toBe(before.settings.monthlyBudget)
    expect(state.items).toHaveLength(before.items.length)
    expect(readdirSync(dataDir).some((name) => name.includes('.corrupt-'))).toBe(true)
  })

  it('sin respaldo falla en vez de sobrescribir con ejemplos', async () => {
    await import('node:fs/promises').then((fs) => fs.mkdir(dataDir, { recursive: true }))
    writeFileSync(stateFile, '{ roto')
    const spy = silence()
    await expect(readState()).rejects.toThrow('state_corrupt')
    spy.mockRestore()
    expect(readFileSync(stateFile, 'utf8')).toBe('{ roto')
  })

  it('migra la versión 1', async () => {
    await import('node:fs/promises').then((fs) => fs.mkdir(dataDir, { recursive: true }))
    const legacy = {
      settings: { currency: 'CLP', monthlyBudget: 0, theme: 'dark', categories: [] },
      items: [{ id: 'a', name: 'Zapatillas trail', url: '', categoryId: 'otros' }],
    }
    writeFileSync(stateFile, JSON.stringify(legacy))
    const state = await readState()
    expect(state.version).toBe(2)
    expect(state.items[0].productType).toBe('shoes')
    expect(state.items[0].sizeSystem).toBe('shoe')
    expect(state.settings.categories.map((category) => category.name)).toContain('Calzado')
  })
})
