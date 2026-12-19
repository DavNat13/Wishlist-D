// src/components/Account/AccountMenu.tsx
import { useEffect, useRef, useState } from 'react'
import { LogOut, MonitorSmartphone, ShieldCheck, ShieldOff } from 'lucide-react'
import { getSessions, logout, revokeAllSessions } from '../../lib/api'
import type { SessionView } from '../../lib/api'
import { browserStorage, clearStateCache } from '../../lib/cache'
import { usePanelTop } from '../../hooks/usePanelTop'
import { useWishlist } from '../../hooks/useWishlist'
import { PushToggle } from '../PushToggle/PushToggle'
import './AccountMenu.css'

function when(iso: string): string {
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

export function AccountMenu() {
  const { reload } = useWishlist()
  const [open, setOpen] = useState(false)
  const [sessions, setSessions] = useState<SessionView[]>([])
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const panelTop = usePanelTop(box, open)

  useEffect(() => {
    if (!open) return
    getSessions().then(setSessions).catch(() => setSessions([]))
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

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      clearStateCache(browserStorage())
    } finally {
      setBusy(false)
      await reload()
    }
  }

  function closeAll() {
    if (!window.confirm('Se cerrará la sesión en todos los dispositivos, incluido este. ¿Continuar?')) return
    void run(revokeAllSessions)
  }

  return (
    <div className="account" ref={box} style={panelTop}>
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Seguridad y sesiones" aria-expanded={open} title="Seguridad y sesiones">
        <ShieldCheck size={18} />
      </button>
      {open ? (
        <div className="account__panel" role="dialog" aria-label="Seguridad y sesiones">
          <header className="account__head">
            <strong>Sesiones abiertas</strong>
            <span>{sessions.length}</span>
          </header>
          <ul className="account__list">
            {sessions.map((session) => (
              <li key={session.id} className={session.current ? 'is-current' : ''}>
                <MonitorSmartphone size={16} />
                <span>
                  <b>{session.device}{session.current ? ' · este dispositivo' : ''}</b>
                  <small>IP {session.ip || '—'} · activo {when(session.lastSeen)} · desde {when(session.createdAt)}</small>
                </span>
              </li>
            ))}
          </ul>
          <PushToggle />
          <footer className="account__actions">
            <button className="btn btn--sm" onClick={() => void run(logout)} disabled={busy}>
              <LogOut size={15} /> Cerrar sesión aquí
            </button>
            <button className="btn btn--sm btn--danger" onClick={closeAll} disabled={busy}>
              <ShieldOff size={15} /> Cerrar todas las sesiones
            </button>
          </footer>
        </div>
      ) : null}
    </div>
  )
}
