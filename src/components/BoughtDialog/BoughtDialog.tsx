// src/components/BoughtDialog/BoughtDialog.tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { useScrollLock } from '../../hooks/useScrollLock'
import { money } from '../../lib/format'
import type { Item } from '../../types'
import './BoughtDialog.css'

const MAX_PAID = 999_999_999

export function parsePaid(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const number = Number(trimmed)
  if (!Number.isInteger(number) || number < 0 || number > MAX_PAID) return null
  return number
}

interface Props {
  item: Item
  onCancel: () => void
  onConfirm: (paidPrice: number) => Promise<void>
}

export function BoughtDialog({ item, onCancel, onConfirm }: Props) {
  const [paid, setPaid] = useState(String(item.price))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useScrollLock()
  const paidNumber = parsePaid(paid)
  const saved = paidNumber === null ? null : item.price - paidNumber
  const vsTarget = paidNumber === null || !item.targetPrice ? null : item.targetPrice - paidNumber

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (paidNumber === null) {
      setError('Ingresa un precio válido')
      return
    }
    setError('')
    setBusy(true)
    try {
      await onConfirm(Math.round(paidNumber))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bought" role="dialog" aria-modal="true" aria-labelledby="bought-title">
      <div className="bought__backdrop" aria-hidden="true" />
      <form className="bought__panel" onSubmit={submit}>
        <header className="bought__head">
          <h2 className="bought__title" id="bought-title">Marcar como comprado</h2>
          <button className="bought__close" type="button" onClick={onCancel} aria-label="Cerrar">
            <X size={17} />
          </button>
        </header>
        <p className="bought__item">{item.name}</p>
        <label className="bought__field">
          <span className="bought__label">Precio pagado (CLP)</span>
          <input
            className="input mono"
            autoFocus
            type="number"
            min="0"
            max={MAX_PAID}
            step="1"
            inputMode="numeric"
            value={paid}
            onChange={(event) => {
              setPaid(event.target.value)
              setError('')
            }}
          />
        </label>
        {saved !== null ? (
          <p className={`bought__calc ${saved >= 0 ? 'is-good' : 'is-over'}`}>
            {saved >= 0 ? `Ahorras ${money(saved)}` : `Pagas ${money(-saved)} más que el precio actual`}
          </p>
        ) : null}
        {vsTarget !== null ? (
          <p className={`bought__calc ${vsTarget >= 0 ? 'is-good' : 'is-over'}`}>
            {vsTarget >= 0
              ? `Frente a tu objetivo: ahorras ${money(vsTarget)}`
              : `Frente a tu objetivo: te pasas por ${money(-vsTarget)}`}
          </p>
        ) : null}
        {error ? <p className="bought__error" role="alert">{error}</p> : null}
        <footer className="bought__foot">
          <button className="btn" type="button" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? 'Guardando…' : 'Confirmar compra'}
          </button>
        </footer>
      </form>
    </div>
  )
}
