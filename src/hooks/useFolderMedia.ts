import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getDemoFolderBundle } from '../lib/demoData'
import { getFolderMetadata, listFolderMediaPage, listSubfolders } from '../lib/driveApi'
import type { BreadcrumbItem, DriveFolder, DriveMediaItem } from '../types/drive'

export interface FolderMediaState {
  folder: DriveFolder | null
  breadcrumbs: BreadcrumbItem[]
  subfolders: DriveFolder[]
  photos: DriveMediaItem[]
  videos: DriveMediaItem[]
  isInitialLoading: boolean
  isBackgroundLoading: boolean
  loadedCount: number
  error: string | null
}

export function useFolderMedia(options: {
  folderId: string | null
  accessToken: string | null
  isDemoMode: boolean
  onFolderLoaded?: (folder: DriveFolder) => void
  onAutoSelectVideoTab?: () => void
}) {
  const { folderId, accessToken, isDemoMode, onFolderLoaded, onAutoSelectVideoTab } = options

  const [folder, setFolder] = useState<DriveFolder | null>(null)
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([])
  const [subfolders, setSubfolders] = useState<DriveFolder[]>([])
  const [allItems, setAllItems] = useState<DriveMediaItem[]>([])
  const [isInitialLoading, setIsInitialLoading] = useState(false)
  const [isBackgroundLoading, setIsBackgroundLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const onFolderLoadedRef = useRef(onFolderLoaded)
  const onAutoSelectVideoTabRef = useRef(onAutoSelectVideoTab)

  useEffect(() => {
    onFolderLoadedRef.current = onFolderLoaded
    onAutoSelectVideoTabRef.current = onAutoSelectVideoTab
  }, [onFolderLoaded, onAutoSelectVideoTab])

  const pushBreadcrumb = useCallback((nextFolder: DriveFolder, resetRoot = false) => {
    setBreadcrumbs((prev) => {
      if (resetRoot) {
        return [{ id: nextFolder.id, name: nextFolder.name }]
      }
      const existingIndex = prev.findIndex((b) => b.id === nextFolder.id)
      if (existingIndex !== -1) {
        return prev.slice(0, existingIndex + 1)
      }
      return [...prev, { id: nextFolder.id, name: nextFolder.name }]
    })
  }, [])

  const resetBreadcrumbsTo = useCallback((rootFolder: DriveFolder) => {
    setBreadcrumbs([{ id: rootFolder.id, name: rootFolder.name }])
  }, [])

  const updateItemThumbnail = useCallback((fileId: string, nextThumbnailLink: string) => {
    setAllItems((prev) =>
      prev.map((item) => (item.id === fileId ? { ...item, thumbnailLink: nextThumbnailLink } : item)),
    )
  }, [])

  const reload = useCallback(() => {
    setReloadNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!folderId) {
      setFolder(null)
      setSubfolders([])
      setAllItems([])
      setIsInitialLoading(false)
      setIsBackgroundLoading(false)
      setError(null)
      return
    }

    // Demo Mode branch
    if (isDemoMode) {
      const bundle = getDemoFolderBundle(folderId)
      setFolder(bundle.folder)
      setSubfolders(bundle.subfolders)
      setAllItems(bundle.items)
      setIsInitialLoading(false)
      setIsBackgroundLoading(false)
      setError(null)

      setBreadcrumbs((prev) => {
        if (bundle.folder.id === 'demo-root') {
          return [{ id: bundle.folder.id, name: bundle.folder.name }]
        }
        const idx = prev.findIndex((b) => b.id === bundle.folder.id)
        if (idx !== -1) return prev.slice(0, idx + 1)
        const root = getDemoFolderBundle('demo-root').folder
        return [
          { id: root.id, name: root.name },
          { id: bundle.folder.id, name: bundle.folder.name },
        ]
      })

      const photoCount = bundle.items.filter((i) => i.kind === 'photo').length
      const videoCount = bundle.items.filter((i) => i.kind === 'video').length
      if (photoCount === 0 && videoCount > 0) {
        onAutoSelectVideoTabRef.current?.()
      }
      onFolderLoadedRef.current?.(bundle.folder)
      return
    }

    if (!accessToken) {
      return
    }

    const controller = new AbortController()
    const { signal } = controller

    setIsInitialLoading(true)
    setIsBackgroundLoading(false)
    setError(null)
    setAllItems([])
    setSubfolders([])

    void (async () => {
      try {
        // Fetch folder metadata, direct subfolders, and first media page concurrently
        const [meta, childrenFolders, firstPage] = await Promise.all([
          getFolderMetadata(folderId, accessToken, signal),
          listSubfolders(folderId, accessToken, signal),
          listFolderMediaPage(folderId, accessToken, undefined, signal, 1000),
        ])

        if (signal.aborted) return

        setFolder(meta)
        setSubfolders(childrenFolders)
        setAllItems(firstPage.items)
        setIsInitialLoading(false)
        pushBreadcrumb(meta, false)
        onFolderLoadedRef.current?.(meta)

        let combined = firstPage.items
        let nextPageToken = firstPage.nextPageToken

        if (nextPageToken) {
          setIsBackgroundLoading(true)
          while (nextPageToken && !signal.aborted) {
            const page = await listFolderMediaPage(folderId, accessToken, nextPageToken, signal, 1000)
            if (signal.aborted) return
            combined = [...combined, ...page.items]
            setAllItems(combined)
            nextPageToken = page.nextPageToken
          }
          if (!signal.aborted) setIsBackgroundLoading(false)
        }

        const photoCount = combined.filter((i) => i.kind === 'photo').length
        const videoCount = combined.filter((i) => i.kind === 'video').length
        if (photoCount === 0 && videoCount > 0) {
          onAutoSelectVideoTabRef.current?.()
        }
      } catch (err) {
        if (signal.aborted) return
        setIsInitialLoading(false)
        setIsBackgroundLoading(false)
        setError(err instanceof Error ? err.message : '폴더 데이터를 불러오지 못했습니다.')
      }
    })()

    return () => {
      controller.abort()
    }
  }, [accessToken, folderId, isDemoMode, pushBreadcrumb, reloadNonce])

  const photos = useMemo(() => allItems.filter((item) => item.kind === 'photo'), [allItems])
  const videos = useMemo(() => allItems.filter((item) => item.kind === 'video'), [allItems])

  return {
    folder,
    breadcrumbs,
    subfolders,
    photos,
    videos,
    allItems,
    isInitialLoading,
    isBackgroundLoading,
    loadedCount: allItems.length,
    error,
    resetBreadcrumbsTo,
    updateItemThumbnail,
    reload,
  }
}
