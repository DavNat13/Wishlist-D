// src/components/ProductSearch/FinderIntro.tsx
import { History, Search } from 'lucide-react'
import './FinderIntro.css'

export const SUGGESTIONS = ['zapatillas running', 'taladro', 'perfume hombre', 'audífonos', 'smartwatch']

interface Props {
  recent: string[]
  onPick: (term: string) => void
}

export function FinderIntro({ recent, onPick }: Props) {
  return (
    <div className="finder__intro">
      {recent.length ? (
        <div className="finder__suggest">
          <span className="finder__suggest-label"><History size={13} /> Recientes</span>
          <div className="finder__terms">
            {recent.map((term) => (
              <button key={term} type="button" className="finder__term" onClick={() => onPick(term)}>{term}</button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="finder__suggest">
        <span className="finder__suggest-label"><Search size={13} /> Prueba con</span>
        <div className="finder__terms">
          {SUGGESTIONS.map((term) => (
            <button key={term} type="button" className="finder__term" onClick={() => onPick(term)}>{term}</button>
          ))}
        </div>
      </div>
      <p className="finder__hint">
        Escribe el nombre o el modelo. Consultamos las tiendas disponibles a la vez; puede tardar unos segundos.
      </p>
    </div>
  )
}
