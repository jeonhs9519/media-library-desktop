/// <reference lib="dom" />
import { contextBridge, ipcRenderer, webUtils } from 'electron'

const blockMouseHistoryNavigation = (event: MouseEvent) => {
  if (event.button !== 3 && event.button !== 4) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
for (const type of ['mousedown', 'mouseup', 'auxclick'] as const) {
  window.addEventListener(type, blockMouseHistoryNavigation, { capture: true, passive: false })
}

const api = {
  clipboard: {
    readText: (): Promise<string> => ipcRenderer.invoke('clipboard:readText'),
  },
  startup: {
    getStatus: () => ipcRenderer.invoke('startup:getStatus'),
    markLibraryReady: () => ipcRenderer.invoke('startup:markLibraryReady'),
    onStatus: (callback: (status: any) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: any) => callback(status)
      ipcRenderer.on('startup:status', listener)
      return () => ipcRenderer.removeListener('startup:status', listener)
    },
    onReady: (callback: (status: any) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: any) => callback(status)
      ipcRenderer.on('startup:ready', listener)
      return () => ipcRenderer.removeListener('startup:ready', listener)
    },
  },
  items: {
    getAll: (params?: any) => ipcRenderer.invoke('items:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('items:getById', { id }),
    add: (data: any) => ipcRenderer.invoke('items:add', data),
    update: (id: number, fields: any) => ipcRenderer.invoke('items:update', { id, ...fields }),
    delete: (id: number) => ipcRenderer.invoke('items:delete', { id }),
    relink: (id: number, newFilePath: string, preview?: boolean) => ipcRenderer.invoke('items:relink', { id, newFilePath, preview }),
    countByFolderPrefix: (folderPath: string) => ipcRenderer.invoke('items:countByFolderPrefix', { folderPath }),
    bulkRelinkFolder: (fromFolder: string, toFolder: string) =>
      ipcRenderer.invoke('items:bulkRelinkFolder', { fromFolder, toFolder }),
    getMoveTargets: (itemId: number) => ipcRenderer.invoke('items:getMoveTargets', { itemId }),
    moveToProfile: (itemId: number, targetProfileId: number) =>
      ipcRenderer.invoke('items:moveToProfile', { itemId, targetProfileId }),
    copyToProfile: (itemId: number, targetProfileId: number) =>
      ipcRenderer.invoke('items:copyToProfile', { itemId, targetProfileId }),
    checkExists: (filePath: string, fileName: string, fileExtension: string) =>
      ipcRenderer.invoke('items:checkExists', { filePath, fileName, fileExtension }),
    importHdtPreview: (filePaths: string[]) => ipcRenderer.invoke('items:importHdtPreview', { filePaths }),
    importHdtApply: (selectedIds: string[]) => ipcRenderer.invoke('items:importHdtApply', { selectedIds }),
    fillMissingMetadata: () => ipcRenderer.invoke('items:fillMissingMetadata'),
    getMetadataFillStatus: () => ipcRenderer.invoke('items:getMetadataFillStatus'),
  },
  thumbnail: {
    get: (id: number) => ipcRenderer.invoke('thumbnail:get', { id }),
    setFromPage: (id: number, pageIndex: number) => ipcRenderer.invoke('thumbnail:setFromPage', { id, pageIndex }),
    setFromTime: (id: number, timeSeconds: number) => ipcRenderer.invoke('thumbnail:setFromTime', { id, timeSeconds }),
    setFromImageData: (id: number, base64: string) => ipcRenderer.invoke('thumbnail:setFromImageData', { id, base64 }),
  },
  tags: {
    rename: (id: number, name: string, profileId: number) => ipcRenderer.invoke('tags:rename', { id, name, profileId }),
    getAll: () => ipcRenderer.invoke('tags:getAll'),
    cleanupUnused: () => ipcRenderer.invoke('tags:cleanupUnused'),
    getUsageCounts: () => ipcRenderer.invoke('tags:getUsageCounts'),
    create: (name: string) => ipcRenderer.invoke('tags:create', { name }),
    delete: (id: number) => ipcRenderer.invoke('tags:delete', { id }),
    assignToItem: (itemId: number, tagId: number) => ipcRenderer.invoke('tags:assignToItem', { itemId, tagId }),
    removeFromItem: (itemId: number, tagId: number) => ipcRenderer.invoke('tags:removeFromItem', { itemId, tagId }),
  },
  reviews: {
    upsert: (itemId: number, rating: number, comment?: string) =>
      ipcRenderer.invoke('reviews:upsert', { itemId, rating, comment }),
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', { key }),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', { key, value }),
  },
  profiles: {
    getStatus: () => ipcRenderer.invoke('profiles:getStatus'),
    clearSelection: () => ipcRenderer.invoke('profiles:clearSelection'),
    select: (profileId: number, useOnNextStartup?: boolean) =>
      ipcRenderer.invoke('profiles:select', { profileId, useOnNextStartup }),
    createAndSelect: (name: string, useOnNextStartup?: boolean) =>
      ipcRenderer.invoke('profiles:createAndSelect', { name, useOnNextStartup }),
    rename: (profileId: number, name: string) => ipcRenderer.invoke('profiles:rename', { profileId, name }),
    getDeleteSummary: (profileId: number) => ipcRenderer.invoke('profiles:getDeleteSummary', { profileId }),
    delete: (profileId: number, mode: 'transfer' | 'delete', targetProfileId?: number, duplicateStrategy?: 'target' | 'source') =>
      ipcRenderer.invoke('profiles:delete', { profileId, mode, targetProfileId, duplicateStrategy }),
  },
  legacyDatabase: {
    preview: (filePath: string) => ipcRenderer.invoke('legacyDatabase:preview', { filePath }),
    import: (filePath: string) => ipcRenderer.invoke('legacyDatabase:import', { filePath }),
  },
  playlists: {
    getDefault: () => ipcRenderer.invoke('playlists:getDefault'),
    getState: () => ipcRenderer.invoke('playlists:getState'),
    getItemPlaylistIds: (itemId: number): Promise<number[]> => ipcRenderer.invoke('playlists:getItemPlaylistIds', { itemId }),
    select: (id: number, profileId: number) => ipcRenderer.invoke('playlists:select', { id, profileId }),
    create: (name: string, profileId: number) => ipcRenderer.invoke('playlists:create', { name, profileId }),
    rename: (id: number, name: string, profileId: number) => ipcRenderer.invoke('playlists:rename', { id, name, profileId }),
    delete: (id: number, profileId: number) => ipcRenderer.invoke('playlists:delete', { id, profileId }),
    getItems: (playlistId?: number) => ipcRenderer.invoke('playlists:getItems', { playlistId }),
    addItem: (itemId: number, position?: number, playlistId?: number) => ipcRenderer.invoke('playlists:addItem', { itemId, position, playlistId }),
    removeItem: (itemId: number, playlistId?: number) => ipcRenderer.invoke('playlists:removeItem', { itemId, playlistId }),
    reorderItems: (itemIds: number[], playlistId?: number) => ipcRenderer.invoke('playlists:reorderItems', { itemIds, playlistId }),
    clear: (playlistId?: number) => ipcRenderer.invoke('playlists:clear', { playlistId }),
  },
  file: {
    openDialog: (filters?: Electron.FileFilter[], singleSelection = false) =>
      ipcRenderer.invoke('file:open-dialog', { filters, singleSelection }),
    openFolderDialog: () => ipcRenderer.invoke('file:open-folder-dialog'),
    checkExists: (filePath: string) => ipcRenderer.invoke('file:check-exists', { filePath }),
    readStat: (filePath: string) => ipcRenderer.invoke('file:read-stat', { filePath }),
    openExternal: (filePath: string) => ipcRenderer.invoke('file:open-external', { filePath }),
    showInFolder: (filePath: string) => ipcRenderer.invoke('file:show-in-folder', { filePath }),
    getPathForFile: (file: any) => webUtils.getPathForFile(file),
  },
  pdf: {
    load: (filePath: string) => ipcRenderer.invoke('pdf:load', { filePath }),
    readFile: (filePath: string) => ipcRenderer.invoke('pdf:readFile', { filePath }),
  },
  cbz: {
    open: (filePath: string): Promise<{ sessionId: string; pages: string[] }> => ipcRenderer.invoke('cbz:open', { filePath }),
    getPage: (sessionId: string, pageIndex: number): Promise<{ data: Uint8Array; mimeType: string }> => ipcRenderer.invoke('cbz:getPage', { sessionId, pageIndex }),
    close: (sessionId: string): Promise<void> => ipcRenderer.invoke('cbz:close', { sessionId }),
  },
  video: {
    getLocalUrl: (filePath: string) => ipcRenderer.invoke('video:getLocalUrl', { filePath }),
  },
  app: {
    reload: () => ipcRenderer.invoke('app:reload'),
    toggleDevTools: () => ipcRenderer.invoke('app:toggleDevTools'),
    zoomIn: () => ipcRenderer.invoke('app:zoomIn'),
    zoomOut: () => ipcRenderer.invoke('app:zoomOut'),
    zoomReset: () => ipcRenderer.invoke('app:zoomReset'),
    getZoomFactor: () => ipcRenderer.invoke('app:getZoomFactor'),
    isCursorInsideWindow: () => ipcRenderer.invoke('app:isCursorInsideWindow'),
  },
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
