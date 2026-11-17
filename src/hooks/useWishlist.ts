// src/hooks/useWishlist.ts
import { useContext } from 'react'
import { WishlistContext } from '../context/WishlistProvider'

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist fuera del provider')
  return context
}
