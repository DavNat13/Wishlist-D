// src/hooks/useItemActions.ts
import { draftPayload } from '../components/ItemModal/draft'
import type { Draft } from '../components/ItemModal/draft'
import { AuthError } from '../lib/api'
import type { NewCategory } from '../lib/api'
import type { Item } from '../types'
import { useToast } from './useToast'
import { useWishlist } from './useWishlist'

export function useItemActions() {
  const { create, update, remove } = useWishlist()
  const toast = useToast()

  async function attempt(task: () => Promise<void>, done: string, failed: string): Promise<boolean> {
    try {
      await task()
      toast.push(done)
      return true
    } catch (error) {
      if (!(error instanceof AuthError)) toast.push(failed, 'error')
      return false
    }
  }

  async function save(draft: Draft, newCategory?: NewCategory) {
    const payload = { ...draftPayload(draft), ...(newCategory ? { newCategory } : {}) }
    if (draft.id) await update(draft.id, payload)
    else await create(payload)
    toast.push('Guardado')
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

  return { save, erase, toggleFavorite, toggleBought }
}
