// src/components/Tabs/Tabs.tsx
import { BadgePercent, ListTodo, PackageCheck } from 'lucide-react'
import './Tabs.css'

interface Props {
  tab: 'pending' | 'bought' | 'deals'
  pending: number
  bought: number
  deals: number
  onChange: (tab: 'pending' | 'bought' | 'deals') => void
}

export function Tabs({ tab, pending, bought, deals, onChange }: Props) {
  return (
    <div className="tabs" role="tablist" aria-label="Vistas">
      <button
        role="tab"
        aria-selected={tab === 'pending'}
        className={`tab ${tab === 'pending' ? 'is-active' : ''}`}
        onClick={() => onChange('pending')}
      >
        <ListTodo size={16} /> Pendientes <span className="tab__count mono">{pending}</span>
      </button>
      <button
        role="tab"
        aria-selected={tab === 'bought'}
        className={`tab ${tab === 'bought' ? 'is-active' : ''}`}
        onClick={() => onChange('bought')}
      >
        <PackageCheck size={16} /> Comprados <span className="tab__count mono">{bought}</span>
      </button>
      <button
        role="tab"
        aria-selected={tab === 'deals'}
        className={`tab ${tab === 'deals' ? 'is-active' : ''}`}
        onClick={() => onChange('deals')}
      >
        <BadgePercent size={16} /> Ofertas <span className="tab__count mono">{deals}</span>
      </button>
    </div>
  )
}
