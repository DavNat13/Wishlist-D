// src/tests/item-draft.test.ts
import { beforeEach, expect, it, vi } from 'vitest'
import { emptyDraft } from '../components/ItemModal/draft'
import type { PreviewResult } from '../types'

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], index: 0 }))
vi.mock('react', () => ({
  useState: (initial: unknown) => {
    const index = hooks.index++
    if (!(index in hooks.slots)) hooks.slots[index] = initial
    return [hooks.slots[index], (value: unknown) => {
      hooks.slots[index] = typeof value === 'function' ? value(hooks.slots[index]) : value
    }]
  },
  useRef: (initial: unknown) => {
    const index = hooks.index++
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial }
    return hooks.slots[index]
  },
  useEffect: () => undefined,
}))

const { useItemDraft } = await import('../components/ItemModal/useItemDraft')
const categories = [
  { id: 'otros', name: 'Otros', color: '#000', favorite: false, order: 0 },
  { id: 'calzado', name: 'Calzado', color: '#000', favorite: false, order: 1 },
]
const preview = {
  name: 'Zapatillas running', productType: 'other', sizeSystem: 'none',
  specs: [], price: null, image: '', store: '', marketRef: '', currency: 'CLP',
  source: 'auto', partial: false,
} as PreviewResult

function render() {
  hooks.index = 0
  return useItemDraft(emptyDraft('otros'), categories)
}

beforeEach(() => { hooks.slots = []; hooks.index = 0 })

it('respeta Otros elegido mientras el preview estaba pendiente', () => {
  const pending = render().apply
  render().selectCategory('otros')
  render()
  pending(preview)
  expect(render().draft.categoryId).toBe('otros')
})

it('respeta la categoría nueva mientras el preview estaba pendiente', () => {
  const pending = render().apply
  render().createCategory({ name: 'Mi categoría', color: '#000' })
  const chosen = render().draft.categoryId
  pending(preview)
  expect(render().draft.categoryId).toBe(chosen)
  expect(render().pendingCategory?.name).toBe('Mi categoría')
})
