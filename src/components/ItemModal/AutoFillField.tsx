// src/components/ItemModal/AutoFillField.tsx
import { useState } from 'react'
import { preview } from '../../lib/api'
import type { PreviewResult } from '../../types'

interface Props {
  url: string
  onUrl: (value: string) => void
  onResult: (result: PreviewResult) => void
  onError: (message: string) => void
}

export function AutoFillField({ url, onUrl, onResult, onError }: Props) {
  const [busy, setBusy] = useState(false)

  async function fill() {
    if (!/^https?:\/\//i.test(url)) {
      onError('Pega un link que empiece con http')
      return
    }
    setBusy(true)
    try {
      onResult(await preview(url))
    } catch {
      onError('No pude leer esa página. Rellena a mano o prueba con otra tienda.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="field field--wide">
      <label className="field__label" htmlFor="url">Link del producto</label>
      <div className="autofill">
        <input
          id="url"
          className="input"
          value={url}
          onChange={(event) => onUrl(event.target.value)}
          placeholder="https://…"
        />
        <button className="btn btn--sm" type="button" onClick={fill} disabled={busy || !url}>
          {busy ? 'Leyendo…' : 'Auto-rellenar'}
        </button>
      </div>
    </div>
  )
}
