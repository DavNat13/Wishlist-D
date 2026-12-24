// server/extractor/index.ts
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct.js'
import { isPlaceholderName } from '../../shared/text.js'
import type { PreviewResult } from '../types.js'
import { BlockedPageError, fetchPage } from './fetchPage.js'
import { cleanTitle, shortTitle, storeFromUrl } from './heuristics.js'
import { fromJsonLd } from './jsonld.js'
import { fromMicrodata } from './microdata.js'
import { fromOpenGraph } from './opengraph.js'
import { linkCandidates, resolveLink } from './link.js'
import { nameFromUrls } from './slug.js'
import { buildSpecs } from './specMerge.js'
import { fromTitle } from './specHeuristics.js'
import { fromSpecTables } from './specTables.js'

const SECURITY = ['protocol_not_allowed', 'port_not_allowed', 'host_not_allowed']

export async function extractPreview(url: string): Promise<PreviewResult> {
  const link = resolveLink(url)
  try {
    const { html, finalUrl } = await fetchPage(link.url)
    const jsonld = fromJsonLd(html)
    const open = fromOpenGraph(html)
    const micro = fromMicrodata(html)
    const store = storeFromUrl(finalUrl)
    const candidates = [jsonld.name, open.name, micro.name, cleanTitle(html)].map((value) => (value ?? '').trim())
    const rawName = candidates.find((value) => !isPlaceholderName(value)) ?? ''
    const name = shortTitle(rawName, store)
    const image = jsonld.image ?? open.image ?? micro.image ?? ''
    const price = jsonld.price ?? open.price ?? micro.price ?? null
    const currency = jsonld.currency ?? open.currency ?? 'CLP'
    const productType = classifyProduct(`${rawName} ${finalUrl}`)
    const specs = buildSpecs(productType, [jsonld.specs ?? {}, fromSpecTables(html), fromTitle(rawName, productType)])
    const sizeSystem = sizeSystemFor(productType, name)
    return { name, price, image, store, currency, sizeSystem, productType, specs, source: 'auto', partial: false, needsName: !name, shipping: jsonld.shipping ?? null }
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (SECURITY.includes(message)) throw error
    const blocked = error instanceof BlockedPageError ? error : null
    const finalUrl = blocked?.finalUrl ?? ''
    const extra = [...(blocked?.urls ?? []), finalUrl]
    const name = nameFromUrls(linkCandidates(url, [link.url, ...extra]))
    const productType = classifyProduct(`${name} ${link.url}`)
    return {
      name,
      price: null,
      image: '',
      store: storeFromUrl(finalUrl) || link.store || storeFromUrl(link.url),
      currency: 'CLP',
      sizeSystem: sizeSystemFor(productType, name),
      productType,
      specs: [],
      source: 'slug',
      partial: true,
      needsName: !name,
    }
  }
}
