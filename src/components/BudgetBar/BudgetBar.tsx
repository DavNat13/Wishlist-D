// src/components/BudgetBar/BudgetBar.tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Wallet } from 'lucide-react'
import { money } from '../../lib/format'
import './BudgetBar.css'

interface Props {
  pending: number
  limit: number
  spentThisMonth: number
  savedThisMonth: number
  onLimit: (value: number) => void
}

export function BudgetBar({ pending, limit, spentThisMonth, savedThisMonth, onLimit }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(limit))
  const ratio = limit > 0 ? Math.min(pending / limit, 1) : 0
  const state = pending > limit ? 'over' : pending > limit * 0.8 ? 'warn' : 'ok'

  function submit(event: FormEvent) {
    event.preventDefault()
    onLimit(Math.max(0, Number(draft) || 0))
    setEditing(false)
  }

  return (
    <section className="budget">
      <div className="budget__head">
        <span className="budget__label">
          <Wallet size={14} /> Presupuesto mensual
        </span>
        {editing ? (
          <form className="budget__edit" onSubmit={submit}>
            <input
              className="input input--sm mono"
              autoFocus
              type="number"
              min="0"
              step="1000"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button className="btn btn--sm" type="submit">OK</button>
          </form>
        ) : (
          <button
            className="budget__amount mono"
            onClick={() => {
              setDraft(String(limit))
              setEditing(true)
            }}
            title="Editar presupuesto"
          >
            {money(limit)}
            <Pencil size={13} />
          </button>
        )}
      </div>
      <div className={`budget__track budget__track--${state}`}>
        <div className="budget__fill" style={{ width: `${ratio * 100}%` }} />
      </div>
      <div className="budget__foot mono">
        <span>{money(pending)} pendiente</span>
        <span>{money(spentThisMonth)} este mes</span>
      </div>
      {savedThisMonth > 0 ? (
        <p className="budget__saved">{`Ahorraste ${money(savedThisMonth)} este mes`}</p>
      ) : null}
    </section>
  )
}
