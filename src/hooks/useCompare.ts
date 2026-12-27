// src/hooks/useCompare.ts
import { useRef, useState } from 'react'
import { MAX_COMPARE } from '../lib/compareProducts'
import type { Item } from '../types'
import { useToast } from './useToast'

export function useCompare(items: Item[]) {
  const toast = useToast()
  const [ids, setIds] = useState<string[]>([])
  const idsRef = useRef<string[]>([])
  const [open, setOpen] = useState(false)
  const selected = ids
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is Item => Boolean(item))

  function apply(next: string[]) {
    idsRef.current = next
    setIds(next)
    if (next.length < 2) setOpen(false)
  }

  function remove(id: string) {
    apply(idsRef.current.filter((value) => value !== id))
  }

  function toggle(item: Item) {
    const current = idsRef.current
    if (current.includes(item.id)) {
      remove(item.id)
      return
    }
    if (current.length >= MAX_COMPARE) {
      toast.push(`Puedes comparar hasta ${MAX_COMPARE} productos`, 'error')
      return
    }
    apply([...current, item.id])
  }

  function clear() {
    idsRef.current = []
    setIds([])
    setOpen(false)
  }

  return { ids, open, setOpen, selected, toggle, remove, clear }
}
