// src/components/Notifications/NotificationBell.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { getNotices, readNotices } from '../../lib/api'
import type { NoticeList } from '../../lib/api'
import { usePanelTop } from '../../hooks/usePanelTop'
import { NotificationPanel } from './NotificationPanel'
import './Notifications.css'

const EVERY = 5 * 60 * 1000

export function NotificationBell({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const [data, setData] = useState<NoticeList>({ notices: [], unread: 0 })
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const panelTop = usePanelTop(box, open)

  const load = useCallback(() => {
    getNotices().then(setData).catch(() => undefined)
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, EVERY)
    const onFocus = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onFocus)
    window.addEventListener('wl:notices', load)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onFocus)
      window.removeEventListener('wl:notices', load)
    }
  }, [load])

  useEffect(() => {
    if (!open) return
    function close(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  async function markAll() {
    setData(await readNotices('all'))
  }

  async function choose(id: number, itemId: string | null) {
    setOpen(false)
    if (itemId) onOpenItem(itemId)
    setData(await readNotices([id]))
  }

  const label = data.unread ? `Avisos: ${data.unread} sin leer` : 'Avisos'
  return (
    <div className="bell" ref={box} style={panelTop}>
      <button
        className="icon-btn bell__btn"
        onClick={() => {
          setOpen(!open)
          if (!open) load()
        }}
        aria-label={label}
        aria-expanded={open}
        title={label}
      >
        <Bell size={18} />
        {data.unread ? <span className="bell__badge mono">{data.unread > 9 ? '9+' : data.unread}</span> : null}
      </button>
      {open ? <NotificationPanel notices={data.notices} unread={data.unread} onChoose={choose} onReadAll={markAll} /> : null}
    </div>
  )
}
