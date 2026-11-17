// src/components/ItemModal/ImageField.tsx
import { useState } from 'react'
import type { DragEvent } from 'react'
import { uploadImage } from '../../lib/api'

interface Props {
  image: string
  onChange: (value: string) => void
  onError: (message: string) => void
}

export function ImageField({ image, onChange, onError }: Props) {
  const [drag, setDrag] = useState(false)

  async function drop(event: DragEvent) {
    event.preventDefault()
    setDrag(false)
    const file = event.dataTransfer.files[0]
    if (!file) return
    try {
      onChange(await uploadImage(file))
    } catch {
      onError('No pude subir la imagen (máx. 50 MB)')
    }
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
      >
        {image ? (
          <img className="drop__preview" src={image} alt="" />
        ) : (
          <span className="drop__hint">Arrastra una foto o pega una URL</span>
        )}
        <input
          className="input"
          value={image}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/uploads/… o https://…"
        />
      </div>
    </div>
  )
}
