// src/tests/capture-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DuplicateDialog } from '../components/DuplicateDialog/DuplicateDialog'
import { ItemModal } from '../components/ItemModal/ItemModal'
import { emptyDraft } from '../components/ItemModal/draft'

const noop = () => {}

describe('captura de artículos', () => {
  it('ofrece alta masiva desde un artículo nuevo', () => {
    const html = renderToStaticMarkup(h(ItemModal, {
      initial: emptyDraft('otros'), categories: [], onClose: noop,
      onSave: async () => {}, onBulk: noop,
    }))
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Varios links<\/button>/)
  })

  it('identifica el conflicto de duplicado para tecnologías de asistencia', () => {
    const html = renderToStaticMarkup(h(DuplicateDialog, {
      name: 'Libro', onOpen: noop, onForce: noop, onCancel: noop,
    }))
    expect(html).toContain('aria-describedby="dupe-description"')
    expect(html).toContain('id="dupe-description"')
  })

  it('bloquea todas las acciones mientras guarda el duplicado', () => {
    const html = renderToStaticMarkup(h(DuplicateDialog, {
      name: 'Libro', busy: true, onOpen: noop, onForce: noop, onCancel: noop,
    }))
    const buttons = html.match(/<button\b[^>]*>/g) ?? []
    expect(buttons).toHaveLength(4)
    expect(buttons.every((button) => button.includes('disabled=""'))).toBe(true)
    expect(html).toContain('Guardando…')
  })
})
