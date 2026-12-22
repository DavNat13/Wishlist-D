// src/App.tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { AuthGate } from './components/AuthGate/AuthGate'
import { BoughtDialog } from './components/BoughtDialog/BoughtDialog'
import { BulkAddModal } from './components/BulkAdd/BulkAddModal'
import { CategoryManager } from './components/CategoryManager/CategoryManager'
import { DuplicateDialog } from './components/DuplicateDialog/DuplicateDialog'
import { ItemDetail } from './components/ItemDetail/ItemDetail'
import { ItemModal } from './components/ItemModal/ItemModal'
import { ProductSearch } from './components/ProductSearch/ProductSearch'
import { WishlistView } from './components/WishlistView/WishlistView'
import { useCapture } from './hooks/useCapture'
import { useItemActions } from './hooks/useItemActions'
import { useShortcuts } from './hooks/useShortcuts'
import { useToast } from './hooks/useToast'
import { useWishlist } from './hooks/useWishlist'
import { totals } from './lib/selectors'
import type { Item } from './types'

export default function App() {
  const { state, saveSettings, setFilters, reload, replace } = useWishlist()
  const toast = useToast()
  const actions = useItemActions()
  const [managing, setManaging] = useState(false)
  const [buying, setBuying] = useState<Item | null>(null)
  const [finderOpen, setFinderOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const itemParamDone = useRef(false)
  const data = state.data
  const capture = useCapture(data, state.offline, state.needsAuth, actions)
  const { modal, detailId, duplicate, setModal, setDetailId, openNew, edit, save } = capture

  useShortcuts(openNew, searchRef)
  useEffect(() => {
    if (!data) return
    const theme = data.settings.theme
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0F172A' : '#F5F7FB')
  }, [data])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const payload = event.data as { type?: string; itemId?: unknown } | null
      if (payload?.type === 'wl-open-item' && typeof payload.itemId === 'string') setDetailId(payload.itemId)
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [setDetailId])
  useEffect(() => {
    if (!data || itemParamDone.current) return
    itemParamDone.current = true
    const id = new URLSearchParams(window.location.search).get('item') ?? ''
    if (!/^[0-9a-f-]{36}$/i.test(id) || !data.items.some((item) => item.id === id)) return
    setDetailId(id)
    window.history.replaceState({}, '', '/')
  }, [data, setDetailId])

  const sums = useMemo(() => (data ? totals(data.items) : null), [data])

  if (state.needsAuth) return <AuthGate onDone={reload} />
  if (!data || !sums) return <div className="boot mono">Cargando…</div>

  const categories = data.settings.categories
  const detail = data.items.find((item) => item.id === detailId) ?? null

  function erase(item: Item) {
    setDetailId(null)
    void actions.erase(item)
  }

  function askBought(item: Item) {
    if (item.bought) { actions.toggleBought(item); return }
    setBuying(item)
  }

  const usage = data.items.reduce<Record<string, number>>((acc, item) => {
    acc[item.categoryId] = (acc[item.categoryId] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="app">
      {state.offline ? (
        <div className="offline-bar" role="status">Sin conexión · solo lectura · última lista guardada</div>
      ) : null}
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
        onFind={state.offline ? undefined : () => setFinderOpen(true)}
        onOpen={(item) => setDetailId(item.id)}
        onEdit={edit}
        onDelete={erase}
        onToggleFavorite={actions.toggleFavorite}
        onToggleBought={askBought}
        onManage={() => setManaging(true)}
        onOpenItem={setDetailId}
      />
      {detail ? (
        <ItemDetail item={detail} items={data.items} category={categories.find((category) => category.id === detail.categoryId)}
          onClose={() => setDetailId(null)} onEdit={edit} onToggleFavorite={actions.toggleFavorite}
          onToggleBought={askBought} onDelete={erase} onState={replace} />
      ) : null}
      {modal ? (
        <ItemModal initial={modal} categories={categories} onClose={() => setModal(null)} onSave={save} onBulk={capture.openBulk}
          onFind={state.offline ? undefined : () => { setModal(null); setFinderOpen(true) }} />
      ) : null}
      {finderOpen ? (
        <ProductSearch onClose={() => setFinderOpen(false)}
          onPick={(offer) => { setFinderOpen(false); capture.openFromSearch(offer) }} />
      ) : null}
      {capture.bulkOpen ? (
        <BulkAddModal onClose={() => capture.setBulkOpen(false)} onCompare={actions.compare} />
      ) : null}
      {buying ? (
        <BoughtDialog item={buying} onCancel={() => setBuying(null)}
          onConfirm={async (paid) => { if (await actions.buy(buying, paid)) setBuying(null) }} />
      ) : null}
      {duplicate ? (
        <DuplicateDialog name={duplicate.name} busy={capture.saving} onOpen={capture.openDuplicate}
          onForce={() => { save(duplicate.draft, duplicate.newCategory, true).catch(() => toast.push('No se pudo guardar', 'error')) }}
          onCancel={() => capture.setDuplicate(null)} />
      ) : null}
      {managing ? (
        <CategoryManager categories={categories} usage={usage} onClose={() => setManaging(false)}
          onSave={async (next) => {
            try { await saveSettings({ categories: next }); setManaging(false); toast.push('Categorías actualizadas') }
            catch { toast.push('No se pudieron guardar las categorías', 'error') }
          }} />
      ) : null}
      {!state.offline ? (
        <button className="fab" onClick={openNew} aria-label="Añadir artículo">
          <Plus size={24} />
        </button>
      ) : null}
    </div>
  )
}
