// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ItemDetailDialogs from '../../src/renderer/src/components/ItemDetail/ItemDetailDialogs'
import { useItemDetail } from '../../src/renderer/src/components/ItemDetail/useItemDetail'
import { buildDisplayItemPath, getItemFileName, getSelectedFileName } from '../../src/renderer/src/components/ItemDetail/formatters'
import type { Translate } from '../../src/renderer/src/i18n'

const mock = vi.hoisted(() => ({
  getById: vi.fn(),
  relink: vi.fn(),
  update: vi.fn(),
  openDialog: vi.fn(),
}))
vi.mock('../../src/renderer/src/api', () => ({
  api: {
    items: { getById: mock.getById, relink: mock.relink, update: mock.update },
    file: { openDialog: mock.openDialog },
    tags: { getUsageCounts: async () => [] },
    thumbnail: { get: async () => null },
  },
}))

const tr: Translate = (key) => key
let root: Root
function Detail() {
  const detail = useItemDetail({ itemId: 7, onClose: () => {}, tr })
  return React.createElement(React.Fragment, null,
    React.createElement('button', { id: 'pick', onClick: detail.handleRelink }, 'Pick'),
    React.createElement('button', { id: 'toggle-editing', onClick: detail.handleToggleEditing }, 'Edit or cancel'),
    React.createElement('button', { id: 'save', onClick: detail.handleSave }, 'Save'),
    React.createElement(ItemDetailDialogs, { detail, tr }),
    React.createElement('output', null, detail.item?.filePath),
    React.createElement('output', { id: 'draft-path' }, detail.draftFilePath),
  )
}
async function click(selector: string) {
  await act(async () => document.querySelector<HTMLButtonElement>(selector)!.click())
}
async function pick(...paths: string[]) {
  mock.openDialog.mockResolvedValueOnce(paths)
  await click('#pick')
}
async function choose(label: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')]
    .find((element) => element.textContent === label)!
  await act(async () => button.click())
}

beforeEach(async () => {
  vi.resetAllMocks()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  mock.getById.mockResolvedValue({ fileName: 'A.book', filePath: '/old', fileExtension: 'pdf' })
  mock.relink.mockResolvedValue({ ok: true })
  mock.update.mockResolvedValue({ ok: true })
  document.body.innerHTML = '<div id="mount"></div>'
  root = createRoot(document.getElementById('mount')!)
  await act(async () => root.render(React.createElement(Detail)))
  await click('#toggle-editing')
})
afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

it('opens a single-file picker directly and stages an unchanged basename until save', async () => {
  await pick('/new/A.book.pdf')
  expect(mock.openDialog).toHaveBeenCalledWith(undefined, true)
  expect(mock.relink).toHaveBeenCalledExactlyOnceWith(7, '/new/A.book.pdf', true)
  expect(document.querySelector('[role=dialog]')).toBeNull()
  expect(document.querySelector('#draft-path')?.textContent).toBe('/new/A.book.pdf')
  expect(document.querySelector('output')?.textContent).toBe('/old')
  expect(mock.update).not.toHaveBeenCalled()
  await click('#toggle-editing')
  expect(document.querySelector('#draft-path')?.textContent).toBe('')
  expect(mock.update).not.toHaveBeenCalled()
})

it('stages a changed basename only after confirmation and persists it only on save', async () => {
  await pick()
  expect(mock.relink).not.toHaveBeenCalled()
  await pick('/new/A.book.cbz')
  expect(document.body.textContent).toContain('detail.relinkNameChangedMessage')
  expect(mock.relink).not.toHaveBeenCalled()
  await choose('common.cancel')
  expect(mock.relink).not.toHaveBeenCalled()
  expect(document.querySelector('output')?.textContent).toBe('/old')
  await pick('/new/A.book.cbz')
  await choose('common.ok')
  expect(mock.relink).toHaveBeenCalledExactlyOnceWith(7, '/new/A.book.cbz', true)
  expect(mock.update).not.toHaveBeenCalled()
  mock.getById.mockResolvedValueOnce({ fileName: 'A.book', filePath: '/new', fileExtension: 'cbz' })
  await click('#save')
  expect(mock.update).toHaveBeenCalledExactlyOnceWith(7, expect.objectContaining({ newFilePath: '/new/A.book.cbz' }))
  expect(document.querySelector('output')?.textContent).toBe('/new')
})

it('retains the current item and shows the existing duplicate message on conflict', async () => {
  mock.relink.mockResolvedValueOnce({
    ok: false, reason: 'duplicate', duplicate: { title: 'Existing', filePath: '/new', fileName: 'A.book', fileExtension: 'pdf' },
  })
  await pick('/new/A.book.pdf')
  expect(document.body.textContent).toContain('detail.relinkDuplicateMessage')
  expect(document.body.textContent).toContain('Existing')
  expect(document.querySelector('output')?.textContent).toBe('/old')
  expect(mock.getById).toHaveBeenCalledTimes(1)
})

it('compares the entire basename including an extension on Windows and POSIX', () => {
  expect(getSelectedFileName(String.raw`\\server\share\A.book.pdf`, '\\')).toBe('A.book.pdf')
  expect(getSelectedFileName('D:/books/A.book.pdf', '\\')).toBe('A.book.pdf')
  expect(getSelectedFileName(String.raw`/files/A\B.pdf`, '/')).toBe(String.raw`A\B.pdf`)
  expect(getItemFileName({ fileName: 'A.book', fileExtension: 'pdf' })).toBe('A.book.pdf')
  expect(getItemFileName({ fileName: 'README' })).toBe('README')
  expect(buildDisplayItemPath({ filePath: String.raw`\\server\share`, fileName: 'A.book', fileExtension: 'pdf' }, '\\'))
    .toBe(String.raw`\\server\share\A.book.pdf`)
  expect(buildDisplayItemPath({ filePath: String.raw`/folder\literal`, fileName: 'A.book', fileExtension: 'pdf' }, '/'))
    .toBe(String.raw`/folder\literal/A.book.pdf`)
})
