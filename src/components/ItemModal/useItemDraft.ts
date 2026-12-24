// src/components/ItemModal/useItemDraft.ts
import { useEffect, useRef, useState } from 'react'
import { isPlaceholderName } from '../../../shared/text'
import { classifyProduct, sizeSystemFor } from '../../../shared/classifyProduct'
import { categoryColor, inferredType, normalizeName, suggestedCategory, suggestedCategoryId } from '../../../shared/categories'
import type { NewCategory } from '../../lib/api'
import { mergeSpecs } from '../../lib/specs'
import type { Category, OfferSummary, PreviewResult, ProductType } from '../../types'
import type { Draft } from './draft'
import { NEW_CATEGORY } from './draft'

function resolveCategory(categories: Category[], type: ProductType, name: string, url: string) {
  const found = suggestedCategoryId(categories, type, name, url)
  if (found) return { id: found, pending: null as NewCategory | null }
  const suggestion = suggestedCategory(inferredType(type, name, url), name)
  if (!suggestion || normalizeName(suggestion) === 'otros') return null
  return { id: NEW_CATEGORY, pending: { name: suggestion, color: categoryColor(suggestion) } }
}

export function useItemDraft(initial: Draft, categories: Category[]) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [pendingCategory, setPendingCategory] = useState<NewCategory | null>(null)
  const [categoryTouched, setCategoryTouched] = useState(false)
  const categoryTouchedRef = useRef(false)
  const priceTouchedRef = useRef(false)
  const [previewOffers, setPreviewOffers] = useState<OfferSummary[]>([])
  const [typeTouched, setTypeTouched] = useState(false)

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    if (key === 'price') priceTouchedRef.current = true
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function setType(type: ProductType) {
    setTypeTouched(true)
    setDraft((current) => ({
      ...current,
      productType: type,
      sizeSystem: sizeSystemFor(type, current.name),
      size: type === 'accessory' ? 'Única' : '',
    }))
  }

  function selectCategory(id: string) {
    categoryTouchedRef.current = true
    setCategoryTouched(true)
    setPendingCategory(null)
    setDraft((current) => ({ ...current, categoryId: id }))
  }

  function createCategory(category: NewCategory) {
    categoryTouchedRef.current = true
    setCategoryTouched(true)
    setPendingCategory(category)
    setDraft((current) => ({ ...current, categoryId: NEW_CATEGORY }))
  }

  function apply(result: PreviewResult) {
    const incomingName = isPlaceholderName(result.name) ? '' : result.name.trim()
    const nameForCategory = incomingName || draft.name
    const type = inferredType(result.productType, nameForCategory, draft.url)
    const resolved = resolveCategory(categories, result.productType, nameForCategory, draft.url)
    const suggestion = suggestedCategory(type, nameForCategory)
    const canChange = !categoryTouchedRef.current && (!draft.categoryId || draft.categoryId === 'otros' || draft.categoryId === NEW_CATEGORY)
    const isClp = !result.currency || result.currency.toUpperCase() === 'CLP'
    const keepPrice = Boolean(result.priceReferential) && priceTouchedRef.current
    setTypeTouched(result.productType !== 'other')
    setPreviewOffers(result.offers ?? [])
    setDraft((current) => {
      const finalType = result.productType === 'other' && current.productType !== 'other' ? current.productType : type
      const system = result.sizeSystem !== 'none' ? result.sizeSystem : sizeSystemFor(finalType, current.name)
      return {
        ...current,
        name: incomingName || current.name,
        price: isClp && !keepPrice ? result.price ?? current.price : current.price,
        shipping: result.shipping ?? current.shipping,
        image: result.image || current.image,
        store: result.store || current.store,
        productType: finalType,
        sizeSystem: system,
        size: system === 'accessory' && !current.size ? 'Única' : current.size,
        specs: mergeSpecs(current.specs, result.specs),
        marketRef: result.marketRef || current.marketRef,
        categoryId: canChange && resolved ? resolved.id : current.categoryId,
      }
    })
    if (canChange) setPendingCategory(resolved?.pending ?? null)
    const messages: string[] = []
    if (result.needsName || (!incomingName && result.partial)) {
      messages.push('No pude obtener el nombre desde el link. Escríbelo o usa Buscar por nombre.')
    } else if (result.partial) {
      messages.push('La tienda bloqueó la lectura. Usa Buscar por nombre o completa el precio y la imagen a mano.')
    }
    if (result.priceReferential) messages.push(`Precio referencial de ${result.referentialStore || result.store || 'otra tienda'}: no se pudo leer la tienda original.`)
    if (!isClp) messages.push(`El precio viene en ${result.currency}; escríbelo en CLP a mano.`)
    if (canChange && resolved?.pending) messages.push(`Se creará la categoría “${resolved.pending.name}” al guardar.`)
    if (canChange && !resolved && type !== 'other') messages.push(`Aún no existe la categoría “${suggestion}”. Créala con el botón Nueva.`)
    setNote(messages.join(' '))
    setError('')
  }

  useEffect(() => {
    if (typeTouched) return
    const name = draft.name.trim()
    if (name.length < 4) return
    const timer = setTimeout(() => {
      const detected = classifyProduct(`${name} ${draft.url}`)
      if (detected === 'other') return
      const resolved = resolveCategory(categories, detected, name, draft.url)
      setDraft((current) => {
        const changeCategory = !categoryTouchedRef.current && (!current.categoryId || current.categoryId === 'otros' || current.categoryId === NEW_CATEGORY)
        return {
          ...current,
          productType: detected,
          sizeSystem: sizeSystemFor(detected, current.name),
          size: detected === 'accessory' ? 'Única' : '',
          categoryId: changeCategory && resolved ? resolved.id : current.categoryId,
        }
      })
      if (!categoryTouchedRef.current && resolved) setPendingCategory(resolved.pending)
    }, 400)
    return () => clearTimeout(timer)
  }, [draft.name, draft.url, typeTouched, categoryTouched, categories])

  return {
    draft,
    note,
    error,
    pendingCategory,
    previewOffers,
    set,
    setType,
    selectCategory,
    createCategory,
    apply,
    setError,
    setNote,
  }
}
