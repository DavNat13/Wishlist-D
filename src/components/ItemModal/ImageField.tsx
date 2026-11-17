// src/components/ItemModal/ImageField.tsx
import { useRef, useState } from 'react'
import type { ClipboardEvent, DragEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { uploadImage } from '../../lib/api'

interface Props {
  image: string
  onChange: (value: string) => void
  onError: (message: string) => void
}

export function ImageField({ image, onChange, onError }: Props) {
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  async function send(file: File | undefined | null) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      onError('Ese archivo no es una imagen')
      return
    }
    setBusy(true)
    try {
      onChange(await uploadImage(file))
    } catch {
      onError('No pude subir la imagen (máx. 50 MB)')
    } finally {
      setBusy(false)
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDrag(false)
    void send(event.dataTransfer.files[0])
  }

  function paste(event: ClipboardEvent) {
    const file = Array.from(event.clipboardData.files).find((entry) => entry.type.startsWith('image/'))
    if (!file) return
    event.preventDefault()
    void send(file)
  }

  return (
    <div className="field field--wide">
      <span className="field__label">Imagen</span>
      <div
        className={`drop ${drag ? 'is-drag' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={drop}
        onPaste={paste}
      >
        {image ? (
          <img className="drop__preview" src={image} alt="" />
        ) : (
          <span className="drop__hint">Arrastra, pega (Ctrl+V) o elige una foto</span>
        )}
        <div className="drop__row">
          <input
            className="input"
            value={image}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/uploads/… o https://…"
          />
          <button className="btn" type="button" onClick={() => picker.current?.click()} disabled={busy}>
            <ImagePlus size={16} />
            {busy ? 'Subiendo…' : 'Elegir foto'}
          </button>
        </div>
        <input
          ref={picker}
          className="sr-only"
          type="file"
          accept="image/*"
          tabIndex={-1}
          onChange={(event) => {
            void send(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
