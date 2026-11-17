// src/components/AuthGate/AuthGate.tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { LockKeyhole, ShoppingBag } from 'lucide-react'
import { login } from '../../lib/api'
import './AuthGate.css'

export function AuthGate({ onDone }: { onDone: () => Promise<void> }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(pin)
      await onDone()
    } catch {
      setError('PIN incorrecto o demasiados intentos')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="gate">
      <form className="gate__panel" onSubmit={submit}>
        <span className="gate__mark" aria-hidden="true">
          <ShoppingBag size={23} strokeWidth={1.9} />
        </span>
        <div className="gate__head">
          <h1 className="gate__title">Wishlist de David</h1>
          <p className="gate__text">Introduce tu PIN para entrar desde este dispositivo.</p>
        </div>
        <label className="gate__field">
          <span className="sr-only">PIN</span>
          <LockKeyhole className="gate__lock" size={16} />
          <input
            className="input gate__input mono"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            placeholder="PIN"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            autoFocus
          />
        </label>
        {error ? <p className="gate__error">{error}</p> : null}
        <button className="btn btn--primary gate__btn" type="submit" disabled={busy || !pin}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
