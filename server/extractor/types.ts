// server/extractor/types.ts
export interface Extracted {
  name?: string
  price?: number
  currency?: string
  image?: string
  brand?: string
  shipping?: number | null
  specs?: Record<string, string>
}
