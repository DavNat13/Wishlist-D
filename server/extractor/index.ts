// server/extractor/index.ts
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct.js'
import type { PreviewResult } from '../types.js'
import { BlockedPageError, fetchPage } from './fetchPage.js'
import { cleanTitle, shortTitle, storeFromUrl } from './heuristics.js'
import { fromJsonLd } from './jsonld.js'
import { fromMicrodata } from './microdata.js'
import { fromOpenGraph } from './opengraph.js'
import { nameFromUrl } from './slug.js'
import { buildSpecs } from './specMerge.js'
import { fromTitle } from './specHeuristics.js'
import { fromSpecTables } from './specTables.js'

const SECURITY = ['protocol_not_allowed', 'port_not_allowed', 'host_not_allowed']

export async function extractPreview(url: string): Promise<PreviewResult> {
  try {
    const { html, finalUrl } = await fetchPage(url)
    const jsonld = fromJsonLd(html)
    const open = fromOpenGraph(html)
    const micro = fromMicrodata(html)
    const store = storeFromUrl(finalUrl)
    const rawName = jsonld.name ?? open.name ?? micro.name ?? cleanTitle(html)
    const name = shortTitle(rawName, store)
    const image = jsonld.image ?? open.image ?? micro.image ?? ''
    const price = jsonld.price ?? open.price ?? micro.price ?? null
    const currency = jsonld.currency ?? open.currency ?? 'CLP'
    const productType = classifyProduct(`${rawName} ${finalUrl}`)
    const specs = buildSpecs(productType, [jsonld.specs ?? {}, fromSpecTables(html), fromTitle(rawName, productType)])
    const sizeSystem = sizeSystemFor(productType, name)
    return { name, price, image, store, currency, sizeSystem, productType, specs, source: 'auto', partial: false, shipping: jsonld.shipping ?? null }
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (SECURITY.includes(message)) throw error
    const finalUrl = error instanceof BlockedPageError ? error.finalUrl : ''
    const name = nameFromUrl(url) || nameFromUrl(finalUrl)
    const productType = classifyProduct(`${name} ${url}`)
    return {
      name,
      price: null,
      image: '',
      store: storeFromUrl(finalUrl) || storeFromUrl(url),
      currency: 'CLP',
      sizeSystem: sizeSystemFor(productType, name),
      productType,
      specs: [],
      source: 'slug',
      partial: true,
    }
  }
}
