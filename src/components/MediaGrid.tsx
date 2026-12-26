import { useEffect, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Film, Image as ImageIcon, Loader2, Star } from 'lucide-react'
import { useGridLayout } from '../hooks/useGridLayout'
import type { DensityOption, DriveMediaItem, MediaTab } from '../types/drive'
import { MediaCard } from './MediaCard'

interface MediaGridProps {
  items: DriveMediaItem[]
  activeTab: MediaTab
  density: DensityOption
  favorites: Set<string>
  favoritesOnly: boolean
  searchQuery: string
  isInitialLoading: boolean
  accessToken: string | null
  isDemoMode: boolean
  onOpenItem: (item: DriveMediaItem) => void
  onToggleFavorite: (fileId: string) => void
  onThumbnailRefreshed: (fileId: string, nextUrl: string) => void
  onResetFilters: () => void
}

export function MediaGrid({
  items,
  activeTab,
  density,
  favorites,
  favoritesOnly,
  searchQuery,
  isInitialLoading,
  accessToken,
  isDemoMode,
  onOpenItem,
  onToggleFavorite,
  onThumbnailRefreshed,
  onResetFilters,
}: MediaGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const metrics = useGridLayout(scrollContainerRef, density)

  const rowCount = Math.ceil(items.length / metrics.columns)

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => metrics.rowHeight + metrics.gap,
    overscan: 3,
  })

  // Re-measure virtualized rows whenever viewport dimensions or density change
  useEffect(() => {
    rowVirtualizer.measure()
  }, [metrics.rowHeight, metrics.gap, metrics.columns, rowVirtualizer])

  // Choose sharper thumbnail resolution for 4-up or HiDPI screens
  const isHiDpi = typeof window !== 'undefined' && window.devicePixelRatio > 1.5
  const thumbSize = density === 4 || isHiDpi ? 1024 : 800

  if (isInitialLoading) {
    return (
      <div
        ref={scrollContainerRef}
        className="flex flex-1 flex-col items-center justify-center gap-3 bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
      >
        <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
        <p className="text-sm font-medium">폴더 미디어 목록을 불러오는 중입니다...</p>
      </div>
    )
  }

  if (items.length === 0) {
    const isFiltered = favoritesOnly || searchQuery.trim().length > 0
    return (
      <div
        ref={scrollContainerRef}
        className="flex flex-1 flex-col items-center justify-center gap-3 bg-[var(--bg-canvas)] px-6 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
          {favoritesOnly ? (
            <Star className="h-6 w-6" />
          ) : activeTab === 'videos' ? (
            <Film className="h-6 w-6" />
          ) : (
            <ImageIcon className="h-6 w-6" />
          )}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {isFiltered
              ? '조건에 맞는 항목이 없습니다'
              : activeTab === 'videos'
                ? '이 폴더에 동영상이 없습니다'
                : '이 폴더에 사진이 없습니다'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {isFiltered
              ? '검색어 또는 즐겨찾기 필터를 해제해 보세요.'
              : '상단 탭을 전환하거나 하위 폴더 또는 다른 폴더를 선택해 보세요.'}
          </p>
        </div>
        {isFiltered && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface)]"
          >
            필터 초기화
          </button>
        )}
      </div>
    )
  }

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalHeight = Math.max(0, rowVirtualizer.getTotalSize() - metrics.gap)

  return (
    <div
      ref={scrollContainerRef}
      id="media-grid-scroll-container"
      className="relative flex-1 overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)]"
    >
      <div
        style={{
          padding: `${metrics.padding}px`,
        }}
      >
        <div
          style={{
            height: `${totalHeight}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {virtualRows.map((virtualRow) => {
            const startIndex = virtualRow.index * metrics.columns
            const rowItems = items.slice(startIndex, startIndex + metrics.columns)

            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${metrics.rowHeight}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${metrics.columns}, minmax(0, 1fr))`,
                  gap: `${metrics.gap}px`,
                }}
              >
                {rowItems.map((item) => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    thumbSize={thumbSize}
                    isFavorite={favorites.has(item.id)}
                    isTouchCompact={metrics.isTouchCompact}
                    accessToken={accessToken}
                    isDemoMode={isDemoMode}
                    onOpen={onOpenItem}
                    onToggleFavorite={onToggleFavorite}
                    onThumbnailRefreshed={onThumbnailRefreshed}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
