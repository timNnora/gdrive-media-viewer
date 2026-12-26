import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchRemoteAppData,
  loadLocalAppDataMirror,
  mergeRecentFolders,
  saveLocalAppDataMirror,
  syncMergedAppData,
  type PendingAppDataDelta,
} from '../lib/appDataSync'
import type { AppDataPayload, RecentFolderEntry, SyncStatus } from '../types/drive'

const DEBOUNCE_MS = 500

export function useAppData(accessToken: string | null, isDemoMode: boolean) {
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    const mirror = loadLocalAppDataMirror()
    return new Set(mirror.favorites)
  })
  const [recentFolders, setRecentFolders] = useState<RecentFolderEntry[]>(() => {
    const mirror = loadLocalAppDataMirror()
    return mirror.recentFolders
  })
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isDemoMode ? 'local-only' : 'idle')

  const deltaRef = useRef<PendingAppDataDelta>({
    addedFavorites: new Set(),
    removedFavorites: new Set(),
    touchedFolders: [],
  })
  const timerRef = useRef<number | null>(null)
  const syncingRef = useRef(false)
  const tokenRef = useRef<string | null>(accessToken)
  const flushSyncRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    tokenRef.current = accessToken
  }, [accessToken])

  const persistLocalMirror = useCallback((nextFavs: Set<string>, nextRecents: RecentFolderEntry[]) => {
    const payload: AppDataPayload = {
      version: 1,
      favorites: Array.from(nextFavs),
      recentFolders: nextRecents,
      updatedAt: new Date().toISOString(),
    }
    saveLocalAppDataMirror(payload)
  }, [])

  const flushSync = useCallback(async () => {
    const token = tokenRef.current
    if (!token || isDemoMode) {
      setSyncStatus('local-only')
      return
    }
    if (syncingRef.current) return

    const hasPending =
      deltaRef.current.addedFavorites.size > 0 ||
      deltaRef.current.removedFavorites.size > 0 ||
      deltaRef.current.touchedFolders.length > 0

    if (!hasPending) return

    const snapshot: PendingAppDataDelta = {
      addedFavorites: new Set(deltaRef.current.addedFavorites),
      removedFavorites: new Set(deltaRef.current.removedFavorites),
      touchedFolders: [...deltaRef.current.touchedFolders],
    }

    deltaRef.current.addedFavorites.clear()
    deltaRef.current.removedFavorites.clear()
    deltaRef.current.touchedFolders = []

    syncingRef.current = true
    setSyncStatus('syncing')

    try {
      const merged = await syncMergedAppData(token, snapshot)
      const nextFavs = new Set(merged.favorites)
      for (const id of deltaRef.current.addedFavorites) nextFavs.add(id)
      for (const id of deltaRef.current.removedFavorites) nextFavs.delete(id)
      const nextRecents = mergeRecentFolders(merged.recentFolders, deltaRef.current.touchedFolders)

      setFavorites(nextFavs)
      setRecentFolders(nextRecents)
      persistLocalMirror(nextFavs, nextRecents)
      setSyncStatus('synced')
    } catch {
      for (const id of snapshot.addedFavorites) {
        if (!deltaRef.current.removedFavorites.has(id)) {
          deltaRef.current.addedFavorites.add(id)
        }
      }
      for (const id of snapshot.removedFavorites) {
        if (!deltaRef.current.addedFavorites.has(id)) {
          deltaRef.current.removedFavorites.add(id)
        }
      }
      deltaRef.current.touchedFolders = mergeRecentFolders(
        snapshot.touchedFolders,
        deltaRef.current.touchedFolders,
      )
      setSyncStatus('error')
    } finally {
      syncingRef.current = false
      if (
        deltaRef.current.addedFavorites.size > 0 ||
        deltaRef.current.removedFavorites.size > 0 ||
        deltaRef.current.touchedFolders.length > 0
      ) {
        if (timerRef.current) window.clearTimeout(timerRef.current)
        timerRef.current = window.setTimeout(() => {
          void flushSyncRef.current()
        }, DEBOUNCE_MS)
      }
    }
  }, [isDemoMode, persistLocalMirror])

  useEffect(() => {
    flushSyncRef.current = flushSync
  }, [flushSync])

  const scheduleSync = useCallback(() => {
    if (isDemoMode || !tokenRef.current) {
      setSyncStatus('local-only')
      return
    }
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      void flushSyncRef.current()
    }, DEBOUNCE_MS)
  }, [isDemoMode])

  // Initial remote hydrate when access token becomes available (or refreshed)
  useEffect(() => {
    if (!accessToken || isDemoMode) return

    let cancelled = false

    void (async () => {
      setSyncStatus('syncing')
      try {
        const hasPending =
          deltaRef.current.addedFavorites.size > 0 ||
          deltaRef.current.removedFavorites.size > 0 ||
          deltaRef.current.touchedFolders.length > 0

        if (hasPending) {
          await flushSyncRef.current()
          return
        }

        const { data } = await fetchRemoteAppData(accessToken)
        if (cancelled) return
        const localMirror = loadLocalAppDataMirror()
        const mergedFavs = new Set<string>(data.favorites)
        const mergedRecents = mergeRecentFolders(data.recentFolders, localMirror.recentFolders)
        setFavorites(mergedFavs)
        setRecentFolders(mergedRecents)
        persistLocalMirror(mergedFavs, mergedRecents)
        setSyncStatus('synced')
      } catch {
        if (!cancelled) setSyncStatus('error')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [accessToken, isDemoMode, persistLocalMirror])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const toggleFavorite = useCallback(
    (fileId: string) => {
      setFavorites((prev) => {
        const next = new Set(prev)
        if (next.has(fileId)) {
          next.delete(fileId)
          deltaRef.current.addedFavorites.delete(fileId)
          deltaRef.current.removedFavorites.add(fileId)
        } else {
          next.add(fileId)
          deltaRef.current.removedFavorites.delete(fileId)
          deltaRef.current.addedFavorites.add(fileId)
        }
        persistLocalMirror(next, recentFolders)
        return next
      })
      scheduleSync()
    },
    [persistLocalMirror, recentFolders, scheduleSync],
  )

  const recordRecentFolder = useCallback(
    (folder: { id: string; name: string }) => {
      const entry: RecentFolderEntry = {
        id: folder.id,
        name: folder.name,
        accessedAt: new Date().toISOString(),
      }
      setRecentFolders((prev) => {
        const next = mergeRecentFolders(prev, [entry])
        persistLocalMirror(favorites, next)
        return next
      })
      deltaRef.current.touchedFolders = mergeRecentFolders(deltaRef.current.touchedFolders, [entry])
      scheduleSync()
    },
    [favorites, persistLocalMirror, scheduleSync],
  )

  return {
    favorites,
    recentFolders,
    syncStatus,
    toggleFavorite,
    recordRecentFolder,
    retrySync: flushSync,
  }
}
