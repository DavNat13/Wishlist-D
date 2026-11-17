// src/App.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { AuthGate } from './components/AuthGate/AuthGate'
import { CategoryManager } from './components/CategoryManager/CategoryManager'
import { ItemDetail } from './components/ItemDetail/ItemDetail'
import { ItemModal } from './components/ItemModal/ItemModal'
import type { Draft } from './components/ItemModal/draft'
import { draftFrom, emptyDraft } from './components/ItemModal/draft'
import { WishlistView } from './components/WishlistView/WishlistView'
import { useItemActions } from './hooks/useItemActions'
import { useShortcuts } from './hooks/useShortcuts'
import { useToast } from './hooks/useToast'
import { useWishlist } from './hooks/useWishlist'
import type { NewCategory } from './lib/api'
import { totals } from './lib/selectors'
import type { Item } from './types'

export default function App() {
  const { state, saveSettings, setFilters, reload, replace } = useWishlist()
  const toast = useToast()
  const actions = useItemActions()
  const [modal, setModal] = useState<Draft | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [managing, setManaging] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const data = state.data

  const openNew = useCallback(() => {
    if (!data) return
    const fallback = data.settings.categories.find((category) => category.id === 'otros')
    setDetailId(null)
    setModal(emptyDraft(fallback?.id ?? data.settings.categories[0]?.id ?? 'otros'))
  }, [data])

  useShortcuts(openNew, searchRef)

  useEffect(() => {
    if (!data) return
    const theme = data.settings.theme
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0F172A' : '#F5F7FB')
  }, [data])

  const sums = useMemo(() => (data ? totals(data.items) : null), [data])

  if (state.needsAuth) return <AuthGate onDone={reload} />
  if (!data || !sums) return <div className="boot mono">Cargando…</div>

  const categories = data.settings.categories
  const detail = data.items.find((item) => item.id === detailId) ?? null

  async function save(draft: Draft, newCategory?: NewCategory) {
    await actions.save(draft, newCategory)
    setModal(null)
  }

  function edit(item: Item) {
    setDetailId(null)
    setModal(draftFrom(item))
  }

  function erase(item: Item) {
    setDetailId(null)
    void actions.erase(item)
  }

  const usage = data.items.reduce<Record<string, number>>((acc, item) => {
    acc[item.categoryId] = (acc[item.categoryId] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="app">
      <WishlistView
        data={data}
        sums={sums}
        filters={state.filters}
        searchRef={searchRef}
        onFilters={setFilters}
        onSettings={(patch) => {
          saveSettings(patch).catch(() => toast.push('No se pudo guardar el ajuste', 'error'))
        }}
        onAdd={openNew}
        onOpen={(item) => setDetailId(item.id)}
        onEdit={edit}
        onDelete={erase}
        onToggleFavorite={actions.toggleFavorite}
        onToggleBought={actions.toggleBought}
        onManage={() => setManaging(true)}
        onOpenItem={setDetailId}
      />
      {detail ? (
        <ItemDetail
          item={detail}
          category={categories.find((category) => category.id === detail.categoryId)}
          onClose={() => setDetailId(null)}
          onEdit={edit}
          onToggleFavorite={actions.toggleFavorite}
          onToggleBought={actions.toggleBought}
          onDelete={erase}
          onState={replace}
        />
      ) : null}
      {modal ? (
        <ItemModal
          initial={modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={save}
        />
      ) : null}
      {managing ? (
        <CategoryManager
          categories={categories}
          usage={usage}
          onClose={() => setManaging(false)}
          onSave={async (next) => {
            try {
              await saveSettings({ categories: next })
              setManaging(false)
              toast.push('Categorías actualizadas')
            } catch {
              toast.push('No se pudieron guardar las categorías', 'error')
            }
          }}
        />
      ) : null}
      <button className="fab" onClick={openNew} aria-label="Añadir artículo">
        <Plus size={24} />
      </button>
    </div>
  )
}
