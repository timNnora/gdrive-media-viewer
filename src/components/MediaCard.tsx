import { memo, useEffect, useRef, useState } from 'react'
import { Film, ImageOff, Play, Star } from 'lucide-react'
import { fetchOriginalMediaBlobUrl, refreshThumbnailLink } from '../lib/driveApi'
import {
  formatDuration,
  getFormatBadgeLabel,
  getResizedThumbnailUrl,
  isBrowserNativeImage,
} from '../lib/format'
import type { DriveMediaItem } from '../types/drive'

interface MediaCardProps {
  item: DriveMediaItem
  thumbSize: number
  isFavorite: boolean
  isTouchCompact: boolean
  accessToken: string | null
  isDemoMode: boolean
  onOpen: (item: DriveMediaItem) => void
  onToggleFavorite: (fileId: string) => void
  onThumbnailRefreshed: (fileId: string, nextUrl: string) => void
}

export const MediaCard = memo(function MediaCard({
  item,
  thumbSize,
  isFavorite,
  isTouchCompact,
  accessToken,
  isDemoMode,
  onOpen,
  onToggleFavorite,
  onThumbnailRefreshed,
}: MediaCardProps) {
  const derivedSrc = item.demoUrl || getResizedThumbnailUrl(item.thumbnailLink, thumbSize) || null

  const [overrideSrc, setOverrideSrc] = useState<{ key: string; url: string | null } | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const retryStageRef = useRef<0 | 1 | 2>(0)

  const srcKey = `${item.id}:${thumbSize}:${item.thumbnailLink || ''}`
  const imgSrc = overrideSrc && overrideSrc.key === srcKey ? overrideSrc.url : derivedSrc
  const loaded = Boolean(imgSrc && loadedSrc === imgSrc)
  const failed =
    failedKey === srcKey ||
    (!imgSrc && (isDemoMode || !accessToken || item.kind !== 'photo' || !isBrowserNativeImage(item)))

  // If Drive did not return a thumbnailLink initially, try alt=media fallback for browser-native photos
  useEffect(() => {
    retryStageRef.current = 0
    if (derivedSrc || isDemoMode || !accessToken) return
    if (item.kind !== 'photo' || !isBrowserNativeImage(item)) return
    let cancelled = false
    void fetchOriginalMediaBlobUrl(item.id, accessToken)
      .then((blobUrl) => {
        if (!cancelled) {
          setOverrideSrc({ key: srcKey, url: blobUrl })
          setFailedKey(null)
        }
      })
      .catch(() => {
        if (!cancelled) setFailedKey(srcKey)
      })
    return () => {
      cancelled = true
    }
  }, [accessToken, derivedSrc, isDemoMode, item, srcKey])

  const handleImageError = async () => {
    if (isDemoMode || !accessToken) {
      setFailedKey(srcKey)
      return
    }

    // Stage 1: Re-fetch fresh thumbnailLink (handles expired/403 short-lived Google links)
    if (retryStageRef.current === 0) {
      retryStageRef.current = 1
      try {
        const freshLink = await refreshThumbnailLink(item.id, accessToken)
        const resized = getResizedThumbnailUrl(freshLink, thumbSize)
        if (freshLink && resized && resized !== imgSrc) {
          onThumbnailRefreshed(item.id, freshLink)
          setOverrideSrc({ key: srcKey, url: resized })
          setFailedKey(null)
          return
        }
      } catch {
        // Continue to stage 2
      }
    }

    // Stage 2: Fallback to alt=media Blob URL for browser-native photos
    if (retryStageRef.current <= 1 && item.kind === 'photo' && isBrowserNativeImage(item)) {
      retryStageRef.current = 2
      try {
        const blobUrl = await fetchOriginalMediaBlobUrl(item.id, accessToken)
        setOverrideSrc({ key: srcKey, url: blobUrl })
        setFailedKey(null)
        return
      } catch {
        // Fall through to placeholder
      }
    }

    setFailedKey(srcKey)
  }

  const durationLabel = item.kind === 'video' ? formatDuration(item.videoMediaMetadata?.durationMillis) : null
  const formatBadge =
    item.kind === 'photo' && !isBrowserNativeImage(item) ? getFormatBadgeLabel(item) : null

  return (
    <div className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left transition duration-150 hover:border-[var(--border-strong)]">
      {/* Main clickable card surface (kept sibling to favorite button for valid a11y) */}
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${item.name} 크게 보기`}
        className="relative flex min-h-0 flex-1 w-full cursor-pointer items-center justify-center overflow-hidden p-1.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] sm:p-2"
      >
        {!failed && imgSrc ? (
          <>
            {!loaded && (
              <div className="absolute inset-2 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
            )}
            <img
              ref={(el) => {
                if (el && el.complete && el.naturalWidth > 0 && loadedSrc !== imgSrc) {
                  setLoadedSrc(imgSrc)
                }
              }}
              src={imgSrc}
              alt={item.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setLoadedSrc(imgSrc)}
              onError={() => {
                void handleImageError()
              }}
              className={`h-full w-full object-contain transition-opacity duration-200 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-4 text-center text-[var(--text-muted)]">
            {item.kind === 'video' ? (
              <Film className="h-8 w-8 opacity-60" />
            ) : (
              <ImageOff className="h-8 w-8 opacity-60" />
            )}
            <span className="line-clamp-2 text-[11px] leading-snug">{item.name}</span>
          </div>
        )}

        {/* Video center play icon */}
        {item.kind === 'video' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition-transform duration-150 group-hover:scale-110">
              <Play className="ml-0.5 h-5 w-5 fill-white" />
            </div>
          </div>
        )}

        {/* Video duration badge */}
        {durationLabel && (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur-sm">
            {durationLabel}
          </span>
        )}

        {/* Non-native format badge (HEIC / DNG / RAW / PSD / TIFF) */}
        {formatBadge && (
          <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-neutral-200 backdrop-blur-sm">
            {formatBadge}
          </span>
        )}

        {/* Desktop hover filename overlay */}
        {!isTouchCompact && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pb-2 pt-7 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <p className="truncate text-xs font-medium text-white" title={item.name}>
              {item.name}
            </p>
          </div>
        )}
      </button>

      {/* Favorite Star button: sibling button, always visible when favorited */}
      <button
        type="button"
        onClick={() => onToggleFavorite(item.id)}
        aria-label={isFavorite ? `${item.name} 즐겨찾기 해제` : `${item.name} 즐겨찾기 추가`}
        aria-pressed={isFavorite}
        className={`absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition ${
          isFavorite
            ? 'bg-black/60 text-amber-400 opacity-100 hover:bg-black/75'
            : isTouchCompact
              ? 'bg-black/45 text-white/80 opacity-90'
              : 'bg-black/50 text-white/85 opacity-0 hover:bg-black/75 hover:text-amber-300 group-hover:opacity-100 focus:opacity-100'
        }`}
      >
        <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
      </button>

      {/* Mobile / Touch compact bottom filename bar */}
      {isTouchCompact && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 px-2.5 py-1.5">
          <span className="truncate text-[11px] font-medium text-[var(--text-primary)]">
            {item.name}
          </span>
        </div>
      )}
    </div>
  )
})
