// src/hooks/useScrollLock.ts
import { useEffect } from 'react'

let locks = 0
let saved = { overflow: '', paddingRight: '' }

export function useScrollLock() {
  useEffect(() => {
    const root = document.documentElement
    if (locks === 0) {
      const gap = window.innerWidth - root.clientWidth
      saved = { overflow: root.style.overflow, paddingRight: document.body.style.paddingRight }
      root.style.overflow = 'hidden'
      if (gap > 0) document.body.style.paddingRight = `${gap}px`
    }
    locks += 1
    return () => {
      locks -= 1
      if (locks === 0) {
        root.style.overflow = saved.overflow
        document.body.style.paddingRight = saved.paddingRight
      }
    }
  }, [])
}
