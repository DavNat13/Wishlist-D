// src/hooks/usePanelTop.ts
import { useLayoutEffect, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'

export function usePanelTop(anchor: RefObject<HTMLElement | null>, open: boolean): CSSProperties {
  const [top, setTop] = useState(0)

  useLayoutEffect(() => {
    if (!open) return
    function measure() {
      const box = anchor.current?.getBoundingClientRect()
      if (box) setTop(Math.round(box.bottom + 8))
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [anchor, open])

  return { '--panel-top': `${top}px` } as CSSProperties
}
