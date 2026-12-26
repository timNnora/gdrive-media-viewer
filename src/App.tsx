import { useCallback, useEffect, useMemo, useState } from 'react'
import { FilterSortBar } from './components/FilterSortBar'
import { LightboxModal } from './components/LightboxModal'
import { MediaGrid } from './components/MediaGrid'
import { ReauthBanner } from './components/ReauthBanner'
import { SubfolderBar } from './components/SubfolderBar'
import { TopBar } from './components/TopBar'
import { WelcomeScreen } from './components/WelcomeScreen'
import { useAppData } from './hooks/useAppData'
import { useFolderMedia } from './hooks/useFolderMedia'
import { useTheme } from './hooks/useTheme'
import { useUrlState } from './hooks/useUrlState'
import { mediaBlobCache } from './lib/blobCache'
import { getGoogleConfig } from './lib/config'
import { DEMO_ROOT_FOLDER_ID } from './lib/demoData'
import { sortMediaItems } from './lib/format'
import {
  clearAccessToken,
  onUnauthorized,
  requestGoogleAccessToken,
} from './lib/googleAuth'
import { openFolderPicker } from './lib/googlePicker'
import type {
  DensityOption,
  DriveFolder,
  DriveMediaItem,
  GoogleConfig,
  MediaTab,
  RecentFolderEntry,
  SortDirection,
  SortKey,
} from './types/drive'

export function App() {
  const { theme, toggleTheme } = useTheme()
  const { urlState, updateUrlState } = useUrlState()

  const [googleConfig, setGoogleConfig] = useState<GoogleConfig>(() => getGoogleConfig())
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [needsReauth, setNeedsReauth] = useState(false)
  const [isDemoMode, setIsDemoMode] = useState(false)

  const [fallbackTab, setFallbackTab] = useState<MediaTab>('photos')
  const activeTab: MediaTab = urlState.tab ?? fallbackTab
  const [density, setDensity] = useState<DensityOption>(4)
  const [searchQuery, setSearchQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  // Listen for 401 responses from Drive API / appData sync without losing current UI state
  useEffect(() => {
    return onUnauthorized(() => {
      setNeedsReauth(true)
      setAccessToken(null)
    })
  }, [])

  const { favorites, recentFolders, syncStatus, toggleFavorite, recordRecentFolder, retrySync } =
    useAppData(accessToken, isDemoMode)

  const activeFolderId = isDemoMode
    ? urlState.folderId || DEMO_ROOT_FOLDER_ID
    : accessToken || needsReauth
      ? urlState.folderId
      : null

  const handleFolderLoaded = useCallback(
    (loadedFolder: DriveFolder) => {
      if (!isDemoMode) {
        recordRecentFolder({ id: loadedFolder.id, name: loadedFolder.name })
      }
    },
    [isDemoMode, recordRecentFolder],
  )

  const handleAutoSelectVideoTab = useCallback(() => {
    // Only auto-switch when user did not explicitly pin a tab in the URL
    if (!urlState.tab) {
      setFallbackTab('videos')
      updateUrlState({ tab: 'videos' }, 'replace')
    }
  }, [updateUrlState, urlState.tab])

  const folderMedia = useFolderMedia({
    folderId: activeFolderId,
    accessToken,
    isDemoMode,
    onFolderLoaded: handleFolderLoaded,
    onAutoSelectVideoTab: handleAutoSelectVideoTab,
  })

  // Ensure sortKey stays valid when switching between Photos & Videos tabs
  const handleTabChange = useCallback(
    (nextTab: MediaTab) => {
      setFallbackTab(nextTab)
      updateUrlState({ tab: nextTab, fileId: null }, 'replace')
      if (nextTab === 'videos' && sortKey === 'capturedTime') {
        setSortKey('name')
      } else if (nextTab === 'photos' && sortKey === 'duration') {
        setSortKey('name')
      }
    },
    [sortKey, updateUrlState],
  )

  const handleSignIn = useCallback(async () => {
    setIsAuthenticating(true)
    setAuthError(null)
    try {
      const token = await requestGoogleAccessToken(googleConfig.clientId)
      setAccessToken(token)
      setNeedsReauth(false)
      setIsDemoMode(false)

      // If no folder in URL, immediately open Google Picker for frictionless onboarding
      if (!urlState.folderId) {
        const picked = await openFolderPicker(token, googleConfig)
        if (picked) {
          folderMedia.resetBreadcrumbsTo(picked)
          updateUrlState({ folderId: picked.id, tab: null, fileId: null }, 'push')
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.')
    } finally {
      setIsAuthenticating(false)
    }
  }, [folderMedia, googleConfig, updateUrlState, urlState.folderId])

  const handleReauth = useCallback(
    async (silent: boolean) => {
      setIsAuthenticating(true)
      setAuthError(null)
      try {
        const token = await requestGoogleAccessToken(googleConfig.clientId, {
          prompt: silent ? '' : 'consent',
        })
        setAccessToken(token)
        setNeedsReauth(false)
        folderMedia.reload()
      } catch (err) {
        if (silent) {
          setAuthError('자동 갱신에 실패했습니다. "다시 로그인" 버튼을 눌러 재인증해 주세요.')
        } else {
          setAuthError(err instanceof Error ? err.message : '재인증에 실패했습니다.')
        }
      } finally {
        setIsAuthenticating(false)
      }
    },
    [folderMedia, googleConfig.clientId],
  )

  const handleOpenPicker = useCallback(async () => {
    if (isDemoMode) {
      setFallbackTab('photos')
      updateUrlState({ folderId: DEMO_ROOT_FOLDER_ID, tab: null, fileId: null }, 'push')
      return
    }
    if (!accessToken) {
      await handleSignIn()
      return
    }
    try {
      const picked = await openFolderPicker(accessToken, googleConfig)
      if (picked) {
        setSearchQuery('')
        setFavoritesOnly(false)
        setFallbackTab('photos')
        folderMedia.resetBreadcrumbsTo(picked)
        updateUrlState({ folderId: picked.id, tab: null, fileId: null }, 'push')
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Picker를 열지 못했습니다.')
    }
  }, [accessToken, folderMedia, googleConfig, handleSignIn, isDemoMode, updateUrlState])

  const handleNavigateFolder = useCallback(
    (nextFolderId: string) => {
      setSearchQuery('')
      setFavoritesOnly(false)
      setFallbackTab('photos')
      updateUrlState({ folderId: nextFolderId, tab: null, fileId: null }, 'push')
    },
    [updateUrlState],
  )

  const handleSelectRecentFolder = useCallback(
    async (entry: RecentFolderEntry) => {
      if (!accessToken && !isDemoMode) {
        updateUrlState({ folderId: entry.id, tab: null, fileId: null }, 'push')
        await handleSignIn()
        return
      }
      folderMedia.resetBreadcrumbsTo({ id: entry.id, name: entry.name })
      handleNavigateFolder(entry.id)
    },
    [accessToken, folderMedia, handleNavigateFolder, handleSignIn, isDemoMode, updateUrlState],
  )

  const handleEnterDemoMode = useCallback(() => {
    setIsDemoMode(true)
    setNeedsReauth(false)
    setAuthError(null)
    setSearchQuery('')
    setFavoritesOnly(false)
    setFallbackTab('photos')
    updateUrlState({ folderId: DEMO_ROOT_FOLDER_ID, tab: 'photos', fileId: null }, 'push')
  }, [updateUrlState])

  const handleSignOut = useCallback(() => {
    clearAccessToken()
    mediaBlobCache.clear()
    setAccessToken(null)
    setNeedsReauth(false)
    setIsDemoMode(false)
    setAuthError(null)
    setSearchQuery('')
    setFavoritesOnly(false)
    updateUrlState({ folderId: null, tab: null, fileId: null }, 'replace')
  }, [updateUrlState])

  const tabItems = activeTab === 'photos' ? folderMedia.photos : folderMedia.videos

  const favoriteCountInTab = useMemo(
    () => tabItems.filter((item) => favorites.has(item.id)).length,
    [favorites, tabItems],
  )

  const filteredAndSortedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = tabItems.filter((item) => {
      if (favoritesOnly && !favorites.has(item.id)) return false
      if (q && !item.name.toLowerCase().includes(q)) return false
      return true
    })
    return sortMediaItems(filtered, sortKey, sortDirection)
  }, [favorites, favoritesOnly, searchQuery, sortDirection, sortKey, tabItems])

  // Resolve Lightbox active index from URL ?fileId=...
  const lightboxIndex = useMemo(() => {
    if (!urlState.fileId) return -1
    return filteredAndSortedItems.findIndex((item) => item.id === urlState.fileId)
  }, [filteredAndSortedItems, urlState.fileId])

  const handleOpenItem = useCallback(
    (item: DriveMediaItem) => {
      updateUrlState({ fileId: item.id, tab: activeTab }, 'replace')
    },
    [activeTab, updateUrlState],
  )

  const handleCloseLightbox = useCallback(() => {
    updateUrlState({ fileId: null }, 'replace')
  }, [updateUrlState])

  const handleSelectLightboxIndex = useCallback(
    (index: number) => {
      const target = filteredAndSortedItems[index]
      if (target) {
        updateUrlState({ fileId: target.id }, 'replace')
      }
    },
    [filteredAndSortedItems, updateUrlState],
  )

  const isInViewer = Boolean((isDemoMode || accessToken || needsReauth) && activeFolderId)

  if (!isInViewer) {
    return (
      <WelcomeScreen
        config={googleConfig}
        onConfigSaved={setGoogleConfig}
        isSignedIn={Boolean(accessToken)}
        isAuthenticating={isAuthenticating}
        authError={authError}
        pendingUrlFolderId={urlState.folderId}
        recentFolders={recentFolders}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={() => void handleSignIn()}
        onOpenPicker={() => void handleOpenPicker()}
        onSelectRecentFolder={(f) => void handleSelectRecentFolder(f)}
        onEnterDemoMode={handleEnterDemoMode}
      />
    )
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        photoCount={folderMedia.photos.length}
        videoCount={folderMedia.videos.length}
        density={density}
        onDensityChange={setDensity}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPicker={() => void handleOpenPicker()}
        recentFolders={recentFolders}
        currentFolderId={activeFolderId}
        onSelectRecentFolder={(f) => void handleSelectRecentFolder(f)}
        syncStatus={syncStatus}
        onRetrySync={() => void retrySync()}
        isDemoMode={isDemoMode}
        onSignOut={handleSignOut}
      />

      {needsReauth && !isDemoMode && (
        <ReauthBanner
          isRenewing={isAuthenticating}
          message={authError}
          onSilentRenew={() => void handleReauth(true)}
          onPopupRenew={() => void handleReauth(false)}
        />
      )}

      <SubfolderBar
        breadcrumbs={folderMedia.breadcrumbs}
        subfolders={folderMedia.subfolders}
        onNavigateFolder={handleNavigateFolder}
      />

      <FilterSortBar
        activeTab={activeTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        favoritesOnly={favoritesOnly}
        onToggleFavoritesOnly={() => setFavoritesOnly((v) => !v)}
        favoriteCountInTab={favoriteCountInTab}
        sortKey={sortKey}
        onSortKeyChange={setSortKey}
        sortDirection={sortDirection}
        onToggleSortDirection={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
        visibleCount={filteredAndSortedItems.length}
        totalTabCount={tabItems.length}
        isBackgroundLoading={folderMedia.isBackgroundLoading}
        loadedTotalCount={folderMedia.loadedCount}
        density={density}
        onDensityChange={setDensity}
      />

      {folderMedia.error && !needsReauth && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs text-rose-400">
          <span>{folderMedia.error}</span>
          <button
            type="button"
            onClick={folderMedia.reload}
            className="rounded-md border border-rose-500/30 px-2.5 py-1 font-medium hover:bg-rose-500/15"
          >
            다시 시도
          </button>
        </div>
      )}

      <MediaGrid
        items={filteredAndSortedItems}
        activeTab={activeTab}
        density={density}
        favorites={favorites}
        favoritesOnly={favoritesOnly}
        searchQuery={searchQuery}
        isInitialLoading={folderMedia.isInitialLoading}
        accessToken={accessToken}
        isDemoMode={isDemoMode}
        onOpenItem={handleOpenItem}
        onToggleFavorite={toggleFavorite}
        onThumbnailRefreshed={folderMedia.updateItemThumbnail}
        onResetFilters={() => {
          setSearchQuery('')
          setFavoritesOnly(false)
        }}
      />

      {lightboxIndex >= 0 && (
        <LightboxModal
          items={filteredAndSortedItems}
          activeIndex={lightboxIndex}
          favorites={favorites}
          accessToken={accessToken}
          isDemoMode={isDemoMode}
          onClose={handleCloseLightbox}
          onSelectIndex={handleSelectLightboxIndex}
          onToggleFavorite={toggleFavorite}
          onThumbnailRefreshed={folderMedia.updateItemThumbnail}
        />
      )}
    </div>
  )
}

export default App
