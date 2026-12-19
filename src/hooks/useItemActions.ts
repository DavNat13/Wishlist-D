// src/hooks/useItemActions.ts
import { draftPayload } from '../components/ItemModal/draft'
import type { Draft } from '../components/ItemModal/draft'
import { AuthError, compareItem } from '../lib/api'
import type { NewCategory } from '../lib/api'
import type { Item } from '../types'
import { useToast } from './useToast'
import { useWishlist } from './useWishlist'

export function useItemActions() {
  const { state, create, update, remove, replace } = useWishlist()
  const toast = useToast()

  async function attempt(task: () => Promise<unknown>, done: string, failed: string): Promise<boolean> {
    try {
      await task()
      toast.push(done)
      return true
    } catch (error) {
      if (!(error instanceof AuthError)) toast.push(failed, 'error')
      return false
    }
  }

  async function save(draft: Draft, newCategory?: NewCategory, allowDuplicate = false): Promise<Item | null> {
    const payload = { ...draftPayload(draft), ...(newCategory ? { newCategory } : {}) }
    if (draft.id) {
      await update(draft.id, payload)
      toast.push('Guardado')
      return null
    }
    const before = new Set((state.data?.items ?? []).map((item) => item.id))
    const next = await create({ ...payload, ...(allowDuplicate ? { allowDuplicate: true } : {}) })
    const created = next.items.find((item) => !before.has(item.id)) ?? null
    toast.push('Guardado')
    return created
  }

  async function compare(id: string) {
    try {
      const result = await compareItem(id)
      replace(result.state)
      window.dispatchEvent(new Event('wl:notices'))
    } catch (error) {
      if (!(error instanceof AuthError)) toast.push('No se pudieron comparar otras tiendas', 'error')
    }
  }

  async function erase(item: Item) {
    if (!window.confirm(`¿Eliminar "${item.name}"?`)) return
    await attempt(() => remove(item.id), 'Eliminado', 'No se pudo eliminar')
  }

  function toggleFavorite(item: Item) {
    update(item.id, { favorite: !item.favorite }).catch((error: unknown) => {
      if (!(error instanceof AuthError)) toast.push('No se pudo cambiar el favorito', 'error')
    })
  }

  function toggleBought(item: Item) {
    const done = item.bought ? 'Vuelve a pendientes' : 'Marcado como comprado'
    void attempt(() => update(item.id, { bought: !item.bought }), done, 'No se pudo actualizar')
  }

  async function buy(item: Item, paidPrice: number): Promise<boolean> {
    return attempt(() => update(item.id, { bought: true, paidPrice }), 'Marcado como comprado', 'No se pudo actualizar')
  }

  return { save, erase, toggleFavorite, toggleBought, buy, compare }
}
