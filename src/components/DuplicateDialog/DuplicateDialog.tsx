// src/components/DuplicateDialog/DuplicateDialog.tsx
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useScrollLock } from '../../hooks/useScrollLock'
import './DuplicateDialog.css'

interface Props {
  name: string
  busy?: boolean
  onOpen: () => void
  onForce: () => void
  onCancel: () => void
}

export function DuplicateDialog({ name, busy = false, onOpen, onForce, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useScrollLock()
  useEffect(() => {
    const node = dialog.current
    const previous = document.activeElement
    node?.showModal()
    return () => {
      node?.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return (
    <dialog className="dupe" ref={dialog} role="dialog" aria-modal="true"
      aria-labelledby="dupe-title" aria-describedby="dupe-description" aria-busy={busy}
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}>
      <div className="dupe__backdrop" aria-hidden="true" />
      <div className="dupe__panel">
        <header className="dupe__head">
          <h2 className="dupe__title" id="dupe-title">Ya está en tu lista</h2>
          <button className="dupe__close" type="button" onClick={onCancel} aria-label="Cerrar" disabled={busy}>
            <X size={17} />
          </button>
        </header>
        <p className="dupe__text" id="dupe-description">Ya tienes “{name}” en tu lista.</p>
        <p className="dupe__hint">Puedes abrir el artículo existente o guardar este como uno nuevo.</p>
        <footer className="dupe__foot">
          <button className="btn btn--primary" type="button" onClick={onOpen} disabled={busy}>Abrir existente</button>
          <button className="btn" type="button" onClick={onForce} disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar de todos modos'}
          </button>
          <button className="btn btn--ghost" type="button" onClick={onCancel} disabled={busy} autoFocus>Cancelar</button>
        </footer>
      </div>
    </dialog>
  )
}
