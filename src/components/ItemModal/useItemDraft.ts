// src/components/ItemModal/useItemDraft.ts
import { useEffect, useRef, useState } from 'react'
import { classifyProduct, sizeSystemFor } from '../../../shared/classifyProduct'
import { categoryCandidates, findCategory, inferredType, suggestedCategory, suggestedCategoryId } from '../../../shared/categories'
import type { NewCategory } from '../../lib/api'
import { mergeSpecs } from '../../lib/specs'
import type { Category, PreviewResult, ProductType } from '../../types'
import type { Draft } from './draft'
import { NEW_CATEGORY } from './draft'

export function useItemDraft(initial: Draft, categories: Category[]) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [pendingCategory, setPendingCategory] = useState<NewCategory | null>(null)
  const [categoryTouched, setCategoryTouched] = useState(false)
  const categoryTouchedRef = useRef(false)
  const [typeTouched, setTypeTouched] = useState(false)

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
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
    const nameForCategory = result.name.trim() || draft.name
    const type = inferredType(result.productType, nameForCategory, draft.url)
    const found = suggestedCategoryId(categories, result.productType, nameForCategory, draft.url)
    const suggestion = suggestedCategory(type, nameForCategory)
    const canChange = !categoryTouchedRef.current && (!draft.categoryId || draft.categoryId === 'otros' || draft.categoryId === NEW_CATEGORY)
    const isClp = !result.currency || result.currency.toUpperCase() === 'CLP'
    setTypeTouched(result.productType !== 'other')
    setDraft((current) => {
      const finalType = result.productType === 'other' && current.productType !== 'other' ? current.productType : type
      const system = result.sizeSystem !== 'none' ? result.sizeSystem : sizeSystemFor(finalType, current.name)
      return {
        ...current,
        name: result.name || current.name,
        price: isClp ? result.price ?? current.price : current.price,
        image: result.image || current.image,
        store: result.store || current.store,
        productType: finalType,
        sizeSystem: system,
        size: system === 'accessory' && !current.size ? 'Única' : current.size,
        specs: mergeSpecs(current.specs, result.specs),
        marketRef: result.marketRef || current.marketRef,
        categoryId: canChange && found ? found : current.categoryId,
      }
    })
    const messages: string[] = []
    if (result.partial) messages.push('La tienda bloqueó la lectura. Revisa el precio y la imagen a mano.')
    if (!isClp) messages.push(`El precio viene en ${result.currency}; escríbelo en CLP a mano.`)
    if (canChange && !found && type !== 'other') {
      messages.push(`Aún no existe la categoría “${suggestion}”. Créala con el botón Nueva.`)
    }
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
      setDraft((current) => {
        if (current.productType === detected) return current
        const found = findCategory(categories, categoryCandidates(detected, name))
        const changeCategory = !categoryTouched && (!current.categoryId || current.categoryId === 'otros')
        return {
          ...current,
          productType: detected,
          sizeSystem: sizeSystemFor(detected, current.name),
          size: detected === 'accessory' ? 'Única' : '',
          categoryId: changeCategory && found ? found : current.categoryId,
        }
      })
    }, 400)
    return () => clearTimeout(timer)
  }, [draft.name, draft.url, typeTouched, categoryTouched, categories])

  return {
    draft,
    note,
    error,
    pendingCategory,
    set,
    setType,
    selectCategory,
    createCategory,
    apply,
    setError,
    setNote,
  }
}
