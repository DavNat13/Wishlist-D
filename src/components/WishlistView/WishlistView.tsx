// src/components/WishlistView/WishlistView.tsx
import { useMemo } from 'react'
import type { RefObject } from 'react'
import { useCompare } from '../../hooks/useCompare'
import { CompareBar } from '../Compare/CompareBar'
import { CompareDialog } from '../Compare/CompareDialog'
import { BudgetBar } from '../BudgetBar/BudgetBar'
import { EmptyState } from '../EmptyState/EmptyState'
import { FilterBar } from '../FilterBar/FilterBar'
import { Header } from '../Header/Header'
import { ItemGrid } from '../ItemGrid/ItemGrid'
import { RefreshAll } from '../RefreshAll/RefreshAll'
import { Tabs } from '../Tabs/Tabs'
import { dealItems } from '../../lib/deals'
import { filterItems, totals } from '../../lib/selectors'
import type { Filters } from '../../lib/selectors'
import type { Item, Settings, State } from '../../types'

interface Props {
  data: State
  sums: ReturnType<typeof totals>
  filters: Filters
  searchRef: RefObject<HTMLInputElement | null>
  onFilters: (patch: Partial<Filters>) => void
  onSettings: (patch: Partial<Settings>) => void
  onAdd: () => void
  onFind?: () => void
  onOpen: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
  onToggleFavorite: (item: Item) => void
  onToggleBought: (item: Item) => void
  onManage: () => void
  onOpenItem: (id: string) => void
}

export function WishlistView({
  data,
  sums,
  filters,
  searchRef,
  onFilters,
  onSettings,
  onAdd,
  onFind,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
  onToggleBought,
  onManage,
  onOpenItem,
}: Props) {
  const compare = useCompare(data.items)
  const filtered = useMemo(() => filterItems(data.items, filters), [data.items, filters])
  const deals = useMemo(() => dealItems(data.items).length, [data.items])
  const categories = data.settings.categories
  const isFiltered = Boolean(
    filters.search || filters.categoryId !== 'all' || filters.type !== 'all' || filters.favoritesOnly,
  )

  function changeTheme() {
    const theme = data.settings.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('wl-theme', theme)
    onSettings({ theme })
  }

  return (
    <>
      <Header
        search={filters.search}
        onSearch={(value) => onFilters({ search: value })}
        theme={data.settings.theme}
        onTheme={changeTheme}
        onAdd={onAdd}
        onFind={onFind}
        searchRef={searchRef}
        count={sums.pendingCount}
        onOpenItem={onOpenItem}
      />
      <main className="shell page stack">
        <div className="row between wrap">
          <div className="view-top">
            <Tabs
              tab={filters.tab}
              pending={sums.pendingCount}
              bought={sums.boughtCount}
              deals={deals}
              onChange={(tab) => onFilters({ tab })}
            />
            <RefreshAll />
          </div>
          <BudgetBar
            pending={sums.pendingTotal}
            limit={data.settings.monthlyBudget}
            spentThisMonth={sums.spentThisMonth}
            savedThisMonth={sums.savedThisMonth}
            onLimit={(value) => onSettings({ monthlyBudget: value })}
          />
        </div>
        <FilterBar
          categories={categories}
          filters={filters}
          onChange={onFilters}
          onManage={onManage}
        />
        {filtered.length === 0 ? (
          <EmptyState tab={filters.tab} filtered={isFiltered} onAdd={onAdd} onFind={onFind} />
        ) : (
          <ItemGrid
            items={filtered}
            categories={categories}
            compareIds={compare.ids}
            onOpen={onOpen}
            onToggleFavorite={onToggleFavorite}
            onToggleBought={onToggleBought}
            onToggleCompare={compare.toggle}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
      </main>
      <CompareBar items={compare.selected} onCompare={() => compare.setOpen(true)} onRemove={compare.remove} onClear={compare.clear} />
      {compare.open ? (
        <CompareDialog
          items={compare.selected}
          categories={categories}
          onClose={() => compare.setOpen(false)}
          onRemove={compare.remove}
        />
      ) : null}
    </>
  )
}
