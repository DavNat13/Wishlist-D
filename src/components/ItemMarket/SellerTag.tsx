// src/components/ItemMarket/SellerTag.tsx
import { BadgeCheck, Store, Users } from 'lucide-react'
import type { OfferSummary } from '../../types'

function simple(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim()
}

export function SellerTag({ offer, itemName }: { offer: OfferSummary; itemName: string }) {
  const seller = offer.seller?.trim() || offer.store
  if (!offer.marketplace) {
    const isStore = simple(seller) === simple(offer.store)
    return (
      <span className="seller seller--store">
        <Store size={12} /> {isStore ? `Vendido por ${offer.store}` : `Vendido por ${seller}`}
      </span>
    )
  }
  const words = simple(seller).split(/\s+/).filter((word) => word.length >= 3 && !['chile', 'store', 'tienda', 'oficial', 'spa'].includes(word))
  const official = words.length > 0 && words.every((word) => simple(itemName).split(/\s+/).includes(word))
  return (
    <span className={`seller ${official ? 'seller--official' : 'seller--market'}`}>
      {official ? <BadgeCheck size={12} /> : <Users size={12} />}
      Marketplace · {seller}{official ? ' · Oficial de la marca' : ''}
    </span>
  )
}
