// src/hooks/useItemActions.ts
import { draftPayload } from '../components/ItemModal/draft'
import type { Draft } from '../components/ItemModal/draft'
import type { NewCategory } from '../lib/api'
import type { Item } from '../types'
import { useToast } from './useToast'
import { useWishlist } from './useWishlist'

export function useItemActions() {
  const { create, update, remove } = useWishlist()
  const toast = useToast()

  async function save(draft: Draft, newCategory?: NewCategory) {
    const payload = { ...draftPayload(draft), ...(newCategory ? { newCategory } : {}) }
    if (draft.id) await update(draft.id, payload)
    else await create(payload)
    toast.push('Guardado')
  }

  async function erase(item: Item) {
    if (!window.confirm(`¿Eliminar "${item.name}"?`)) return
    await remove(item.id)
    toast.push('Eliminado')
  }

  function toggleFavorite(item: Item) {
    void update(item.id, { favorite: !item.favorite })
  }

  function toggleBought(item: Item) {
    void update(item.id, { bought: !item.bought })
    toast.push(item.bought ? 'Vuelve a pendientes' : 'Marcado como comprado')
  }

  return { save, erase, toggleFavorite, toggleBought }
}
