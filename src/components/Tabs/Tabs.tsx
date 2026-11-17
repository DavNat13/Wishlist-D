// src/components/Tabs/Tabs.tsx
import { ListTodo, PackageCheck } from 'lucide-react'
import './Tabs.css'

interface Props {
  tab: 'pending' | 'bought'
  pending: number
  bought: number
  onChange: (tab: 'pending' | 'bought') => void
}

export function Tabs({ tab, pending, bought, onChange }: Props) {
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
    </div>
  )
}
