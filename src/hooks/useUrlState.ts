import { useCallback, useEffect, useState } from 'react'
import type { MediaTab } from '../types/drive'

export interface UrlViewerState {
  folderId: string | null
  tab: MediaTab | null
  fileId: string | null
}

function readUrlState(): UrlViewerState {
  const params = new URLSearchParams(window.location.search)
  const folderId = params.get('folderId')?.trim() || null
  const rawTab = params.get('tab')
  const tab: MediaTab | null = rawTab === 'photos' || rawTab === 'videos' ? rawTab : null
  const fileId = params.get('fileId')?.trim() || null
  return { folderId, tab, fileId }
}

function writeUrlState(next: UrlViewerState, mode: 'replace' | 'push' = 'replace'): void {
  const url = new URL(window.location.href)
  if (next.folderId) url.searchParams.set('folderId', next.folderId)
  else url.searchParams.delete('folderId')

  if (next.tab && next.folderId) url.searchParams.set('tab', next.tab)
  else url.searchParams.delete('tab')

  if (next.fileId && next.folderId) url.searchParams.set('fileId', next.fileId)
  else url.searchParams.delete('fileId')

  const nextHref = `${url.pathname}${url.search}${url.hash}`
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (nextHref === currentHref) return

  if (mode === 'push') {
    window.history.pushState(null, '', nextHref)
  } else {
    window.history.replaceState(null, '', nextHref)
  }
}

export function useUrlState() {
  const [urlState, setUrlState] = useState<UrlViewerState>(() => readUrlState())

  useEffect(() => {
    const handlePopState = () => {
      setUrlState(readUrlState())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const updateUrlState = useCallback(
    (patch: Partial<UrlViewerState>, mode: 'replace' | 'push' = 'replace') => {
      setUrlState((prev) => {
        const next: UrlViewerState = {
          folderId: patch.folderId !== undefined ? patch.folderId : prev.folderId,
          tab: patch.tab !== undefined ? patch.tab : prev.tab,
          fileId: patch.fileId !== undefined ? patch.fileId : prev.fileId,
        }
        writeUrlState(next, mode)
        return next
      })
    },
    [],
  )

  return { urlState, updateUrlState }
}
