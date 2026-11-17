// src/hooks/useShortcuts.ts
import { useEffect } from 'react'
import type { RefObject } from 'react'

export function useShortcuts(onNew: () => void, searchRef: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName ?? ''
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        onNew()
      }
      if (event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNew, searchRef])
}
