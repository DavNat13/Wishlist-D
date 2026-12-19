// src/components/BulkAdd/BulkAddResults.tsx
import type { BulkResult } from '../../lib/bulk'

const labels = { pending: 'Pendiente', added: 'Añadido', duplicate: 'Duplicado', error: 'Con error' }

export function bulkSummary(results: BulkResult[]): string {
  const count = (status: BulkResult['status']) => results.filter((row) => row.status === status).length
  return `${count('added')} añadidos · ${count('duplicate')} duplicados · ${count('error')} con error`
}

export function BulkAddResults({ results, busy }: { results: BulkResult[]; busy: boolean }) {
  if (!results.length) return null
  return (
    <section className="bulk__results" aria-label="Resultados por línea">
      <p role="status">{busy ? 'Procesando links… ' : ''}{bulkSummary(results)}</p>
      <ol className="bulk__list">
        {results.map((row) => (
          <li className={`bulk__result bulk__result--${row.status}`} key={row.line}>
            <div className="bulk__result-head">
              <span>Línea {row.line}</span><strong>{labels[row.status]}</strong>
            </div>
            {row.name ? <p>{row.name}</p> : null}
            <p className="bulk__url">{row.url}</p>
            {row.message ? <p>{row.message}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  )
}
