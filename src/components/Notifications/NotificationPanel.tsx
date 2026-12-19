// src/components/Notifications/NotificationPanel.tsx
import { AlertTriangle, ArrowDown, ArrowUp, CalendarClock, Info, LogIn, PackageCheck, ShieldAlert, Target, Trophy } from 'lucide-react'
import type { Notice } from '../../types'

interface Props {
  notices: Notice[]
  unread: number
  onChoose: (id: number, itemId: string | null) => void
  onReadAll: () => void
}

const ICONS: Record<Notice['kind'], typeof Info> = {
  price_drop: ArrowDown,
  price_rise: ArrowUp,
  back_in_stock: PackageCheck,
  better_offer: Trophy,
  check_failed: AlertTriangle,
  info: Info,
  login: LogIn,
  security: ShieldAlert,
  target_hit: Target,
  date_soon: CalendarClock,
}

function when(iso: string): string {
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

export function NotificationPanel({ notices, unread, onChoose, onReadAll }: Props) {
  return (
    <div className="bell__panel" role="dialog" aria-label="Avisos">
      <header className="bell__head">
        <strong>Avisos</strong>
        {unread ? <button className="bell__link" onClick={onReadAll}>Marcar todo como leído</button> : null}
      </header>
      {notices.length === 0 ? (
        <p className="bell__empty">Sin avisos todavía. Te avisaremos cuando algo baje de precio o aparezca más barato en otra tienda.</p>
      ) : (
        <ul className="bell__list">
          {notices.map((notice) => {
            const Icon = ICONS[notice.kind] ?? Info
            return (
              <li key={notice.id}>
                <button className={`bell__item kind-${notice.kind} ${notice.read ? '' : 'is-unread'}`} onClick={() => onChoose(notice.id, notice.itemId)}>
                  <span className="bell__icon"><Icon size={15} /></span>
                  <span className="bell__text">
                    <b>{notice.title}</b>
                    {notice.body ? <span>{notice.body}</span> : null}
                    <small>{when(notice.createdAt)}</small>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
