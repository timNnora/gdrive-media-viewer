import { useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Star, X } from 'lucide-react'
import type { DriveMediaItem } from '../types/drive'
import { Filmstrip } from './Filmstrip'
import { PhotoLightbox } from './PhotoLightbox'
import { VideoLightbox } from './VideoLightbox'

interface LightboxModalProps {
  items: DriveMediaItem[]
  activeIndex: number
  favorites: Set<string>
  accessToken: string | null
  isDemoMode: boolean
  onClose: () => void
  onSelectIndex: (index: number) => void
  onToggleFavorite: (fileId: string) => void
  onThumbnailRefreshed: (fileId: string, nextUrl: string) => void
}

export function LightboxModal({
  items,
  activeIndex,
  favorites,
  accessToken,
  isDemoMode,
  onClose,
  onSelectIndex,
  onToggleFavorite,
  onThumbnailRefreshed,
}: LightboxModalProps) {
  const currentItem = items[activeIndex]
  const hasPrev = activeIndex > 0
  const hasNext = activeIndex < items.length - 1

  const handlePrev = () => {
    if (hasPrev) onSelectIndex(activeIndex - 1)
  }

  const handleNext = () => {
    if (hasNext) onSelectIndex(activeIndex + 1)
  }

  // Minimal agreed keyboard shortcuts: ArrowLeft, ArrowRight, Escape only
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowLeft') {
        if (activeIndex > 0) {
          e.preventDefault()
          onSelectIndex(activeIndex - 1)
        }
      } else if (e.key === 'ArrowRight') {
        if (activeIndex < items.length - 1) {
          e.preventDefault()
          onSelectIndex(activeIndex + 1)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, items.length, onClose, onSelectIndex])

  // Preload previous 1 and next 2 items
  const preloadItems = useMemo(() => {
    const list: DriveMediaItem[] = []
    if (activeIndex - 1 >= 0) list.push(items[activeIndex - 1])
    if (activeIndex + 1 < items.length) list.push(items[activeIndex + 1])
    if (activeIndex + 2 < items.length) list.push(items[activeIndex + 2])
    return list
  }, [activeIndex, items])

  if (!currentItem) return null

  const isFavorite = favorites.has(currentItem.id)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentItem.name}
      className="fixed inset-0 z-50 flex flex-col bg-[#090a0d]/96 text-white backdrop-blur-md"
    >
      {/* Top chrome bar — always accessible outside video iframe */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/50 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium tabular-nums text-neutral-300">
            {activeIndex + 1} / {items.length}
          </span>
          <h2 className="truncate text-sm font-medium text-white" title={currentItem.name}>
            {currentItem.name}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            id="btn-lightbox-favorite"
            type="button"
            onClick={() => onToggleFavorite(currentItem.id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
              isFavorite
                ? 'border-amber-400/40 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
                : 'border-white/15 bg-white/5 text-neutral-200 hover:bg-white/15'
            }`}
            aria-pressed={isFavorite}
          >
            <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span className="hidden sm:inline">{isFavorite ? '즐겨찾기됨' : '즐겨찾기'}</span>
          </button>

          {currentItem.kind === 'video' && currentItem.webViewLink && !isDemoMode && (
            <a
              id="link-open-video-drive"
              href={currentItem.webViewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-neutral-200 transition hover:bg-white/15"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Drive에서 열기</span>
            </a>
          )}

          <button
            id="btn-lightbox-close"
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-neutral-200 transition hover:bg-white/15"
            aria-label="닫기 (Esc)"
            title="닫기 (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Stage + External Left/Right Nav Arrows */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {hasPrev && (
          <button
            id="btn-lightbox-prev"
            type="button"
            onClick={handlePrev}
            aria-label="이전 항목 (←)"
            title="이전 (←)"
            className="absolute left-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/85 sm:left-3"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {hasNext && (
          <button
            id="btn-lightbox-next"
            type="button"
            onClick={handleNext}
            aria-label="다음 항목 (→)"
            title="다음 (→)"
            className="absolute right-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/85 sm:right-3"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {currentItem.kind === 'photo' ? (
          <PhotoLightbox
            key={currentItem.id}
            item={currentItem}
            preloadItems={preloadItems}
            accessToken={accessToken}
            isDemoMode={isDemoMode}
            onPrev={handlePrev}
            onNext={handleNext}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onThumbnailRefreshed={onThumbnailRefreshed}
          />
        ) : (
          <VideoLightbox item={currentItem} isDemoMode={isDemoMode} />
        )}
      </div>

      {/* Bottom synchronized Filmstrip */}
      <Filmstrip
        items={items}
        activeIndex={activeIndex}
        favorites={favorites}
        onSelectIndex={onSelectIndex}
      />
    </div>
  )
}
