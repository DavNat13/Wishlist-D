// src/components/RefreshAll/RefreshAll.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getRefreshAll, startRefreshAll } from '../../lib/api'
import type { RefreshStatus } from '../../lib/api'
import { useToast } from '../../hooks/useToast'
import { useWishlist } from '../../hooks/useWishlist'
import './RefreshAll.css'

const OUTDATED = 'El servidor tiene una versión anterior. Reinícialo (cierra start.bat y ábrelo de nuevo).'

function result(status: RefreshStatus): string {
  const summary = status.summary
  if (status.error) return `No se pudieron actualizar los precios: ${status.error}`
  if (!summary) return 'La actualización se interrumpió (¿se reinició el servidor?). Inténtalo de nuevo.'
  const parts = [`${summary.checked} revisados`]
  if (summary.changed) parts.push(`${summary.changed} con precio nuevo`)
  if (summary.notices) parts.push(`${summary.notices} avisos`)
  if (summary.warnings) parts.push(`${summary.warnings} con avisos`)
  if (summary.failed) parts.push(`${summary.failed} con error`)
  return `Precios actualizados: ${parts.join(' · ')}`
}

export function RefreshAll() {
  const { reload } = useWishlist()
  const toast = useToast()
  const [status, setStatus] = useState<RefreshStatus | null>(null)
  const timer = useRef<number | null>(null)

  const finish = useCallback(async (final: RefreshStatus) => {
    await reload()
    window.dispatchEvent(new Event('wl:notices'))
    toast.push(result(final), final.error ? 'error' : 'success')
  }, [reload, toast])

  const poll = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      try {
        const next = await getRefreshAll()
        setStatus(next)
        if (next.running) poll()
        else await finish(next)
      } catch (error) {
        if (error instanceof Error && error.message === 'http_404') {
          setStatus(null)
          toast.push(OUTDATED, 'error')
          return
        }
        poll()
      }
    }, 2000)
  }, [finish, toast])

  useEffect(() => {
    getRefreshAll().then((current) => {
      setStatus(current)
      if (current.running) poll()
    }).catch(() => undefined)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [poll])

  async function start() {
    try {
      setStatus(await startRefreshAll())
      poll()
    } catch (error) {
      const outdated = error instanceof Error && error.message === 'outdated_server'
      toast.push(outdated ? OUTDATED : 'No se pudo iniciar la actualización. Revisa tu conexión.', 'error')
    }
  }

  const running = Boolean(status?.running)
  const label = running ? `Actualizando ${status?.done ?? 0}/${status?.total || '…'}` : 'Actualizar precios'
  const percent = running && status?.total ? Math.round((status.done / status.total) * 100) : 0
  return (
    <button className="btn refresh-all" onClick={() => void start()} disabled={running} aria-live="polite" title="Revisa el precio de todos los pendientes y los compara con otras tiendas">
      <RefreshCw size={16} className={running ? 'spin' : ''} />
      <span>{label}</span>
      {running ? <span className="refresh-all__bar" style={{ width: `${percent}%` }} aria-hidden="true" /> : null}
    </button>
  )
}
