// src/components/AuthGate/AuthGate.tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { KeyRound, LockKeyhole, ShoppingBag } from 'lucide-react'
import { getAuthConfig, login } from '../../lib/api'
import './AuthGate.css'

export function AuthGate({ onDone }: { onDone: () => Promise<void> }) {
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const [totp, setTotp] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getAuthConfig().then((config) => setTotp(config.totp)).catch(() => undefined)
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(pin, code)
      await onDone()
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : ''
      setError(message === 'too_many_attempts'
        ? 'Demasiados intentos. Espera 15 minutos antes de volver a probar.'
        : totp ? 'La clave o el código no son correctos.' : 'La clave no es correcta.')
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  const ready = pin.length > 0 && (!totp || code.length === 6)
  return (
    <div className="gate">
      <form className="gate__panel" onSubmit={submit}>
        <span className="gate__mark" aria-hidden="true">
          <ShoppingBag size={23} strokeWidth={1.9} />
        </span>
        <div className="gate__head">
          <h1 className="gate__title">Wishlist de David</h1>
          <p className="gate__text">
            {totp ? 'Escribe tu clave y el código de 6 dígitos de tu app de autenticación.' : 'Escribe tu clave para entrar desde este dispositivo.'}
          </p>
        </div>
        <label className="gate__field">
          <span className="sr-only">Clave</span>
          <LockKeyhole className="gate__lock" size={16} />
          <input
            className="input gate__input"
            type="password"
            autoComplete="current-password"
            placeholder="Clave"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            autoFocus
          />
        </label>
        {totp ? (
          <label className="gate__field">
            <span className="sr-only">Código de 6 dígitos</span>
            <KeyRound className="gate__lock" size={16} />
            <input
              className="input gate__input mono"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="Código de 6 dígitos"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
        ) : null}
        {error ? <p className="gate__error" role="alert">{error}</p> : null}
        <button className="btn btn--primary gate__btn" type="submit" disabled={busy || !ready}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
