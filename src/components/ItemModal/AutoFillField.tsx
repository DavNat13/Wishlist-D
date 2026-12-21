// src/components/ItemModal/AutoFillField.tsx
import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, PackageSearch, Sparkles } from 'lucide-react'
import { preview } from '../../lib/api'
import type { PreviewResult } from '../../types'

interface Props {
  url: string
  autoFill?: boolean
  onUrl: (value: string) => void
  onResult: (result: PreviewResult) => void
  onError: (message: string) => void
  onFind?: () => void
}

const VALID = /^https?:\/\/[^\s/]+\.[^\s/]+/i

export function AutoFillField({ url, autoFill, onUrl, onResult, onError, onFind }: Props) {
  const [busy, setBusy] = useState(false)
  const lastRead = useRef(autoFill ? '' : url.trim())
  const latest = useRef(0)

  async function fill(target = url.trim()) {
    if (!VALID.test(target)) {
      onError('Pega un link que empiece con http')
      return
    }
    const ticket = ++latest.current
    lastRead.current = target
    setBusy(true)
    try {
      const result = await preview(target)
      if (ticket === latest.current) onResult(result)
    } catch {
      if (ticket === latest.current) onError('No pude leer esa página. Rellena a mano o prueba con otra tienda.')
    } finally {
      if (ticket === latest.current) setBusy(false)
    }
  }

  useEffect(() => {
    const target = url.trim()
    if (!VALID.test(target) || target === lastRead.current) return
    const timer = setTimeout(() => void fill(target), 700)
    return () => clearTimeout(timer)
  }, [url])

  return (
    <div className="field field--wide">
      <label className="field__label" htmlFor="url">Link del producto</label>
      <div className="autofill">
        <input
          id="url"
          className="input"
          value={url}
          onChange={(event) => onUrl(event.target.value)}
          placeholder="Pega el link y se rellena solo"
          inputMode="url"
        />
        <button className="btn btn--sm autofill__btn" type="button" onClick={() => void fill()} disabled={busy || !url} aria-label="Volver a leer el link">
          {busy ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />}
          <span className="autofill__text">{busy ? 'Leyendo…' : 'Volver a leer'}</span>
        </button>
      </div>
      <div className="autofill__alt">
        <span className="field__hint">
          {busy ? 'Buscando nombre, precio, foto y características…' : 'Lee la tienda y la compara con SoloTodo, Falabella y más.'}
        </span>
        {onFind ? (
          <button className="autofill__find" type="button" onClick={onFind}>
            <PackageSearch size={13} /> Buscar por nombre
          </button>
        ) : null}
      </div>
    </div>
  )
}
