// shared/searchTypes.ts
import type { OfferSummary } from './types'

export interface SearchOffer extends OfferSummary {
  image: string
  score: number
}

export interface SearchResponse {
  offers: SearchOffer[]
  failed: string[]
}
