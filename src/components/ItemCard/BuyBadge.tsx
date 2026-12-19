// src/components/ItemCard/BuyBadge.tsx
import { VERDICT_LABEL, type Verdict } from '../../../shared/priceVerdict'

export function BuyBadge({ verdict }: { verdict: Verdict }) {
  if (verdict === 'unknown') return null
  return <span className={`buy-badge buy-badge--${verdict}`}>{VERDICT_LABEL[verdict]}</span>
}
