import { useState, useEffect } from 'react'
import { api } from '../../api'
import type { Item, Tag } from '../../types'
import type { Translate } from '../../i18n'
import type { ItemEditForm, UsedTag } from './types'
import { buildDisplayItemPath, getItemFileName, getSelectedFileName, isReservedTagName } from './formatters'

function getEditForm(item?: Item | null): ItemEditForm {
  return {
    title: item?.title || '',
    contentType: item?.contentType || 'other',
    language: item?.language || 'unspecified',
    author: item?.author || '',
    memo: item?.memo || '',
    sourceUrl: item?.sourceUrl || '',
    watched: item?.watched === 1,
  }
}

export function useItemDetail({
  itemId,
  onClose,
  tr,
}: {
  itemId: number
  onClose: () => void
  tr: Translate
}) {
  const [item, setItem] = useState<Item | null>(null)
  const [usedTags, setUsedTags] = useState<UsedTag[]>([])
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<ItemEditForm>(() => getEditForm())
  const [reviewModal, setReviewModal] = useState(false)
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' })
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  const [newTagName, setNewTagName] = useState('')
  const [tagInputError, setTagInputError] = useState('')
  const [relinkBusy, setRelinkBusy] = useState(false)
  const [draftFilePath, setDraftFilePath] = useState<string | null>(null)
  const [pendingRelink, setPendingRelink] = useState<{
    filePath: string
    existingFileName: string
    selectedFileName: string
  } | null>(null)
  const [relinkDuplicate, setRelinkDuplicate] = useState<{
    targetPath: string
    duplicatePath: string
    duplicateTitle?: string
  } | null>(null)
  const [relinkErrorOpen, setRelinkErrorOpen] = useState(false)
  const [relinkErrorMessage, setRelinkErrorMessage] = useState('')
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  useEffect(() => {
    const load = async () => {
      const data = await api.items.getById(itemId)
      setItem(data)
      setEditForm(getEditForm(data))
      if (data?.review) {
        setReviewForm({ rating: data.review.rating, comment: data.review.comment || '' })
      }
      const thumb = await api.thumbnail.get(itemId)
      if (thumb) setThumbnail(`data:image/jpeg;base64,${thumb}`)
    }
    load()
    api.tags.getUsageCounts().then(setUsedTags)
  }, [itemId])

  const handleToggleEditing = () => {
    setDraftFilePath(null)
    setEditForm(getEditForm(item))
    setEditing(!editing)
  }

  const handleSave = () => runRelink(async () => {
    const normalizedForm = {
      ...editForm,
      title: editForm.title.trim(),
      author: editForm.author.trim(),
      memo: editForm.memo.trim(),
      sourceUrl: editForm.sourceUrl.trim(),
    }
    const result = await api.items.update(itemId, {
      ...normalizedForm,
      watched: editForm.watched ? 1 : 0,
      ...(draftFilePath ? { newFilePath: draftFilePath } : {}),
    })
    if (draftFilePath && !acceptRelinkResult(result, draftFilePath)) return

    const data = await api.items.getById(itemId)
    setItem(data)
    setEditForm(normalizedForm)
    setDraftFilePath(null)
    setEditing(false)
  })

  const handleDelete = () => {
    setDeleteConfirmOpen(true)
  }

  const handleDeleteConfirm = async () => {
    setDeleteBusy(true)
    try {
      await api.items.delete(itemId)
      setDeleteConfirmOpen(false)
      onClose()
    } catch (error) {
      console.error('Failed to delete item:', error)
      setDeleteBusy(false)
    }
  }

  const showRelinkError = (message: string) => {
    setRelinkErrorMessage(message)
    setRelinkErrorOpen(true)
  }

  const acceptRelinkResult = (result: Awaited<ReturnType<typeof api.items.relink>>, newFilePath: string) => {
    if (result?.ok === true) return true
    if (result?.reason === 'duplicate') {
      const duplicate = result.duplicate
      setRelinkDuplicate({
        targetPath: result.targetPath || newFilePath,
        duplicatePath: duplicate ? buildDisplayItemPath(duplicate) : '',
        duplicateTitle: duplicate?.title,
      })
    } else {
      showRelinkError(String(result?.message || ''))
    }
    return false
  }

  const stageRelink = async (newFilePath: string) => {
    const result = await api.items.relink(itemId, newFilePath, true)
    if (acceptRelinkResult(result, newFilePath)) setDraftFilePath(newFilePath)
  }

  const runRelink = async (action: () => Promise<void>) => {
    if (relinkBusy) return
    setRelinkBusy(true)
    try {
      await action()
    } catch (error) {
      showRelinkError(error instanceof Error ? error.message : String(error ?? ''))
    } finally {
      setRelinkBusy(false)
    }
  }

  const handleRelink = () => runRelink(async () => {
    if (!item || pendingRelink) return
    const [newFilePath] = await api.file.openDialog(undefined, true)
    if (!newFilePath) return

    const existingFileName = draftFilePath ? getSelectedFileName(draftFilePath) : getItemFileName(item)
    const selectedFileName = getSelectedFileName(newFilePath)
    if (existingFileName !== selectedFileName) {
      setPendingRelink({ filePath: newFilePath, existingFileName, selectedFileName })
      return
    }

    await stageRelink(newFilePath)
  })

  const handleRelinkConfirm = () => runRelink(async () => {
    if (!pendingRelink) return
    setPendingRelink(null)
    await stageRelink(pendingRelink.filePath)
  })

  const handleAddTag = async () => {
    const trimmed = newTagName.trim()
    await commitTagName(trimmed)
  }

  const commitTagName = async (trimmed: string) => {
    if (!trimmed) return
    if (isReservedTagName(trimmed, tr('filters.untagged'))) {
      setTagInputError(tr('detail.invalidTagNameShort'))
      window.setTimeout(() => setTagInputError(''), 2600)
      return
    }

    let tag: Tag | undefined = usedTags.find((t) => t.name === trimmed)

    if (!tag) {
      try {
        tag = await api.tags.create(trimmed)
      } catch {
        const refreshedTags = await api.tags.getAll()
        tag = refreshedTags.find((t: Tag) => t.name === trimmed)
      }
    }

    if (!tag) return

    await api.tags.assignToItem(itemId, tag.id)
    setNewTagName('')
    const data = await api.items.getById(itemId)
    setItem(data)
    const refreshedUsedTags = await api.tags.getUsageCounts()
    setUsedTags(refreshedUsedTags)
  }

  const handleRemoveTag = async (tagId: number) => {
    await api.tags.removeFromItem(itemId, tagId)
    const data = await api.items.getById(itemId)
    setItem(data)
    const refreshedUsedTags = await api.tags.getUsageCounts()
    setUsedTags(refreshedUsedTags)
  }

  const handleReviewSave = async () => {
    const comment = reviewForm.comment.trim()
    await api.reviews.upsert(itemId, reviewForm.rating, comment)
    setReviewForm((form) => ({ ...form, comment }))
    setReviewModal(false)
    const data = await api.items.getById(itemId)
    setItem(data)
  }

  return {
    item,
    editing,
    handleToggleEditing,
    editForm,
    setEditForm,
    thumbnail,
    usedTags,
    newTagName,
    setNewTagName,
    tagInputError,
    setTagInputError,
    reviewModal,
    setReviewModal,
    reviewForm,
    setReviewForm,
    relinkBusy,
    draftFilePath,
    pendingRelink,
    setPendingRelink,
    relinkDuplicate,
    setRelinkDuplicate,
    relinkErrorOpen,
    setRelinkErrorOpen,
    relinkErrorMessage,
    setRelinkErrorMessage,
    deleteConfirmOpen,
    setDeleteConfirmOpen,
    deleteBusy,
    handleSave,
    handleDelete,
    handleDeleteConfirm,
    handleRelink,
    handleRelinkConfirm,
    handleAddTag,
    commitTagName,
    handleRemoveTag,
    handleReviewSave,
  }
}
