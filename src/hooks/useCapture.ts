// src/hooks/useCapture.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { classifyProduct, sizeSystemFor } from '../../shared/classifyProduct'
import { readShare } from '../../shared/share'
import { draftFrom, emptyDraft } from '../components/ItemModal/draft'
import type { Draft } from '../components/ItemModal/draft'
import { DuplicateError } from '../lib/api'
import type { NewCategory } from '../lib/api'
import type { Item, SearchOffer, State } from '../types'
import type { useItemActions } from './useItemActions'

interface Duplicate {
  id: string
  name: string
  draft: Draft
  newCategory?: NewCategory
}

export function useCapture(
  data: State | null,
  offline: boolean,
  needsAuth: boolean,
  actions: ReturnType<typeof useItemActions>,
) {
  const [modal, setModal] = useState<Draft | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const shareDone = useRef(false)
  const categoryId = data?.settings.categories.find((category) => category.id === 'otros')?.id
    ?? data?.settings.categories[0]?.id ?? 'otros'
  const canCapture = Boolean(data) && !offline && !needsAuth

  const openNew = useCallback(() => {
    if (!canCapture) return
    setDetailId(null)
    setModal(emptyDraft(categoryId))
  }, [canCapture, categoryId])

  const openFromSearch = useCallback((offer: SearchOffer) => {
    if (!canCapture) return
    const type = classifyProduct(`${offer.title} ${offer.url}`)
    setDetailId(null)
    setModal({
      ...emptyDraft(categoryId),
      name: offer.title,
      price: offer.price,
      url: offer.url,
      image: offer.image,
      store: offer.store,
      productType: type,
      sizeSystem: sizeSystemFor(type, offer.title),
      size: type === 'accessory' ? 'Única' : '',
    })
  }, [canCapture, categoryId])

  useEffect(() => {
    if (!canCapture || shareDone.current) return
    shareDone.current = true
    const url = readShare(window.location)
    if (!url) return
    setDetailId(null)
    setModal({ ...emptyDraft(categoryId), url, autoFill: true })
    window.history.replaceState({}, '', '/')
  }, [canCapture, categoryId])

  async function save(draft: Draft, newCategory?: NewCategory, allowDuplicate = false) {
    if (pending.current) return
    if (!canCapture) throw new Error('Captura no disponible')
    pending.current = true
    setSaving(true)
    try {
      const created = await actions.save(draft, newCategory, allowDuplicate)
      setModal(null)
      setDuplicate(null)
      if (created?.tracking) void actions.compare(created.id)
    } catch (error) {
      if (error instanceof DuplicateError) {
        setDuplicate({ id: error.itemId, name: error.itemName, draft, newCategory })
        return
      }
      throw error
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  function edit(item: Item) {
    setDetailId(null)
    setModal(draftFrom(item))
  }

  function openBulk() {
    if (!canCapture || pending.current) return
    setModal(null)
    setBulkOpen(true)
  }

  function openDuplicate() {
    if (!duplicate || pending.current) return
    setDetailId(duplicate.id)
    setModal(null)
    setDuplicate(null)
  }

  return {
    modal, detailId, duplicate, bulkOpen, saving,
    setModal, setDetailId, setDuplicate, setBulkOpen,
    openNew, openFromSearch, edit, save, openBulk, openDuplicate,
  }
}
