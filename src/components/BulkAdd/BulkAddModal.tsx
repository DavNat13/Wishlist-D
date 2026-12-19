// src/components/BulkAdd/BulkAddModal.tsx
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { useWishlist } from '../../hooks/useWishlist'
import { useToast } from '../../hooks/useToast'
import { useScrollLock } from '../../hooks/useScrollLock'
import { preview } from '../../lib/api'
import { parseUrlList } from '../../lib/bulk'
import type { BulkResult } from '../../lib/bulk'
import { BulkAddResults, bulkSummary } from './BulkAddResults'
import { processBulk } from './processBulk'
import './BulkAdd.css'

interface Props {
  onClose: () => void
  onCompare: (id: string) => void
}

export function BulkAddModal({ onClose, onCompare }: Props) {
  const { state, create } = useWishlist()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<BulkResult[]>([])
  const running = useRef(false)
  const panel = useRef<HTMLFormElement>(null)
  const parsed = parseUrlList(text)
  useScrollLock()

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    panel.current?.querySelector('textarea')?.focus()
    return () => previous?.focus()
  }, [])

  function close() {
    if (!running.current) onClose()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (running.current || !state.data || !text.trim()) return
    running.current = true
    setBusy(true)
    try {
      const completed = await processBulk(text, { data: state.data, create, preview, onCompare, onProgress: setResults })
      setResults(completed)
      toast.push(bulkSummary(completed))
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return (
    <div className="bulk" role="dialog" aria-modal="true" aria-labelledby="bulk-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); close() }
        if (event.key !== 'Tab') return
        const elements = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)')
        if (!elements?.length) { event.preventDefault(); return }
        const first = elements[0], last = elements[elements.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }}>
      <div className="bulk__backdrop" aria-hidden="true" onClick={close} />
      <form className="bulk__panel" ref={panel} onSubmit={submit} aria-busy={busy}>
        <header className="bulk__head">
          <h2 id="bulk-title">Añadir varios links</h2>
          <button className="bulk__close" type="button" aria-label="Cerrar" disabled={busy} onClick={close}>
            <X size={18} />
          </button>
        </header>
        <label className="bulk__field" htmlFor="bulk-links">Un link por línea, hasta 20 por lote</label>
        <textarea id="bulk-links" className="input bulk__input" rows={6} value={text} disabled={busy}
          placeholder="https://tienda.cl/producto" onChange={(event) => setText(event.target.value)}
          aria-describedby="bulk-help" spellCheck={false} />
        <p id="bulk-help" className="bulk__hint">
          {parsed.invalid || parsed.overLimit
            ? `${parsed.invalid} inválidos · ${parsed.overLimit} fuera del límite. Se mostrarán en los resultados.`
            : 'Los links repetidos se omiten. Compararemos otras tiendas después de guardar.'}
        </p>
        <BulkAddResults results={results} busy={busy} />
        <footer className="bulk__foot">
          <button className="btn" type="button" disabled={busy} onClick={close}>Cerrar</button>
          <button className="btn btn--primary" type="submit" disabled={busy || !text.trim() || !state.data}>
            {busy ? 'Añadiendo…' : 'Añadir links'}
          </button>
        </footer>
      </form>
    </div>
  )
}
