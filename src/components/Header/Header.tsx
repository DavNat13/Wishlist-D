// src/components/Header/Header.tsx
import type { RefObject } from 'react'
import { Moon, PackageSearch, Plus, Search, ShoppingBag, Sun } from 'lucide-react'
import { AccountMenu } from '../Account/AccountMenu'
import { NotificationBell } from '../Notifications/NotificationBell'
import './Header.css'

interface Props {
  search: string
  onSearch: (value: string) => void
  theme: 'dark' | 'light'
  onTheme: () => void
  onAdd: () => void
  onFind?: () => void
  searchRef: RefObject<HTMLInputElement | null>
  count: number
  onOpenItem: (id: string) => void
}

export function Header({ search, onSearch, theme, onTheme, onAdd, onFind, searchRef, count, onOpenItem }: Props) {
  return (
    <header className="header">
      <div className="shell header__inner">
        <div className="header__brand">
          <span className="header__mark" aria-hidden="true">
            <ShoppingBag size={21} strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="header__title">Wishlist-D</h1>
            <p className="header__meta">
              {count} {count === 1 ? 'pendiente' : 'pendientes'} · CLP
            </p>
          </div>
        </div>
        <div className="header__tools">
          <label className="search">
            <span className="sr-only">Buscar</span>
            <Search className="search__icon" size={17} />
            <input
              ref={searchRef}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Buscar… ( / )"
              type="search"
            />
          </label>
          <NotificationBell onOpenItem={onOpenItem} />
          <AccountMenu />
          <button className="icon-btn" onClick={onTheme} aria-label="Cambiar tema" title="Cambiar tema">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {onFind ? (
            <button className="icon-btn" onClick={onFind} aria-label="Buscar producto por nombre" title="Buscar producto por nombre">
              <PackageSearch size={18} />
            </button>
          ) : null}
          <button className="btn btn--primary header__add" onClick={onAdd}>
            <Plus size={17} /> Añadir
          </button>
        </div>
      </div>
    </header>
  )
}
