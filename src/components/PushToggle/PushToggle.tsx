// src/components/PushToggle/PushToggle.tsx
import { useEffect, useState } from 'react'
import { BellOff, BellRing } from 'lucide-react'
import { getPushConfig, pushSubscribe, pushUnsubscribe } from '../../lib/api'
import { pushSupported, urlBase64ToUint8Array } from '../../lib/push'
import { useToast } from '../../hooks/useToast'

type PushState = 'loading' | 'unsupported' | 'off' | 'on' | 'denied' | 'error'

const INFO = 'Los avisos llegan aunque la app esté cerrada. En iPhone requiere instalar la PWA en la pantalla de inicio.'

export function PushToggle() {
  const toast = useToast()
  const [state, setState] = useState<PushState>('loading')
  const [publicKey, setPublicKey] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    if (!pushSupported()) {
      setState('unsupported')
      return
    }
    async function load() {
      try {
        const config = await getPushConfig()
        if (!active) return
        if (!config.enabled || !config.publicKey) {
          setState('unsupported')
          return
        }
        setPublicKey(config.publicKey)
        const reg = await navigator.serviceWorker.ready
        const sub = await reg.pushManager.getSubscription()
        if (!active) return
        if (sub) setState('on')
        else if (Notification.permission === 'denied') setState('denied')
        else setState('off')
      } catch {
        if (active) setState('error')
      }
    }
    void load()
    return () => { active = false }
  }, [])

  async function enable() {
    setBusy(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setState('denied')
        return
      }
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      })
      await pushSubscribe(sub.toJSON())
      setState('on')
      toast.push('Avisos activados')
    } catch {
      setState('error')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await sub.unsubscribe()
        await pushUnsubscribe(sub.endpoint)
      }
      setState('off')
      toast.push('Avisos desactivados')
    } catch {
      setState('error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="push" aria-label="Avisos push">
      <strong className="push__title">Avisos push</strong>
      {state === 'loading' ? <p className="push__note">Revisando este dispositivo…</p> : null}
      {state === 'on' ? (
        <>
          <p className="push__status">Avisos activados en este dispositivo.</p>
          <button type="button" className="btn btn--sm push__btn" onClick={() => void disable()} disabled={busy}>
            <BellOff size={15} /> Desactivar en este dispositivo
          </button>
        </>
      ) : null}
      {state === 'off' || state === 'error' ? (
        <button type="button" className="btn btn--sm push__btn" onClick={() => void enable()} disabled={busy}>
          <BellRing size={15} /> Activar avisos en este dispositivo
        </button>
      ) : null}
      {state === 'error' ? <p className="push__error" role="alert">No se pudieron activar los avisos</p> : null}
      {state === 'denied' ? <p className="push__note">Los avisos están bloqueados en este navegador.</p> : null}
      {state === 'unsupported' || state === 'off' ? <p className="push__note">{INFO}</p> : null}
    </section>
  )
}
