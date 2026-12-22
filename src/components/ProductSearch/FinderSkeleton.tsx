// src/components/ProductSearch/FinderSkeleton.tsx
import './FinderSkeleton.css'

export function FinderSkeleton() {
  return (
    <div className="finder__skeleton" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div className="sk-row" key={row}>
          <span className="sk-box sk-thumb" />
          <span className="sk-lines">
            <span className="sk-box sk-line sk-line--short" />
            <span className="sk-box sk-line" />
            <span className="sk-box sk-line sk-line--mid" />
          </span>
          <span className="sk-box sk-price" />
        </div>
      ))}
    </div>
  )
}
