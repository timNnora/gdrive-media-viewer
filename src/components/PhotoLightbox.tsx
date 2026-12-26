import { useCallback, useEffect, useRef, useState } from 'react'
import { Grid2x2, ImageOff, Loader2, Maximize2, RotateCcw, Sparkles, ZoomIn, ZoomOut } from 'lucide-react'
import { fetchOriginalMediaBlobUrl, refreshThumbnailLink } from '../lib/driveApi'
import {
  formatBytes,
  getFormatBadgeLabel,
  getResizedThumbnailUrl,
  GIF_AUTO_LOAD_LIMIT_BYTES,
  isBrowserNativeImage,
  isGifItem,
  isTransparentCapable,
} from '../lib/format'
import type { DriveMediaItem } from '../types/drive'

interface PhotoLightboxProps {
  item: DriveMediaItem
  preloadItems: DriveMediaItem[]
  accessToken: string | null
  isDemoMode: boolean
  onPrev: () => void
  onNext: () => void
  hasPrev: boolean
  hasNext: boolean
  onThumbnailRefreshed: (fileId: string, nextUrl: string) => void
}

const MIN_SCALE = 1
const MAX_SCALE = 5

export function PhotoLightbox({
  item,
  preloadItems,
  accessToken,
  isDemoMode,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onThumbnailRefreshed,
}: PhotoLightboxProps) {
  const isNative = isBrowserNativeImage(item)
  const isGif = isGifItem(item)
  const isLargeGif = isGif && item.size > GIF_AUTO_LOAD_LIMIT_BYTES
  const canShowCheckerboard = isTransparentCapable(item)

  const cachedThumb = item.demoUrl || getResizedThumbnailUrl(item.thumbnailLink, 1024) || null
  const highResUrl = item.demoHighResUrl || item.demoUrl || getResizedThumbnailUrl(item.thumbnailLink, 2400) || null

  const [displaySrc, setDisplaySrc] = useState<string | null>(cachedThumb)
  const [stage, setStage] = useState<'thumb' | 'highres' | 'original'>(item.demoUrl ? 'highres' : 'thumb')
  const [isLoadingOriginal, setIsLoadingOriginal] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [checkerboard, setCheckerboard] = useState(false)

  // Zoom & Pan state
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null)
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null)
  const originalRequestedRef = useRef(false)

  const loadOriginalBlob = useCallback(async () => {
    if (originalRequestedRef.current || !isNative) return
    if (isDemoMode) {
      originalRequestedRef.current = true
      setStage('original')
      return
    }
    if (!accessToken) return

    originalRequestedRef.current = true
    setIsLoadingOriginal(true)
    try {
      const blobUrl = await fetchOriginalMediaBlobUrl(item.id, accessToken)
      setDisplaySrc(blobUrl)
      setStage('original')
      setLoadError(false)
    } catch {
      originalRequestedRef.current = false
    } finally {
      setIsLoadingOriginal(false)
    }
  }, [accessToken, isDemoMode, isNative, item.id])

  // Stage 1: Upgrade to =s2400 (or auto-load original for GIF <= 20MB)
  useEffect(() => {
    let cancelled = false

    if (isDemoMode) return

    // Auto-load original alt=media for animated GIFs <= 20MB
    if (isGif && !isLargeGif && accessToken) {
      originalRequestedRef.current = true
      void fetchOriginalMediaBlobUrl(item.id, accessToken)
        .then((blobUrl) => {
          if (!cancelled) {
            setDisplaySrc(blobUrl)
            setStage('original')
            setLoadError(false)
          }
        })
        .catch(() => {
          originalRequestedRef.current = false
        })
      return () => {
        cancelled = true
      }
    }

    if (!highResUrl) {
      if (isNative && accessToken) {
        originalRequestedRef.current = true
        void fetchOriginalMediaBlobUrl(item.id, accessToken)
          .then((blobUrl) => {
            if (!cancelled) {
              setDisplaySrc(blobUrl)
              setStage('original')
              setLoadError(false)
            }
          })
          .catch(() => {
            originalRequestedRef.current = false
            if (!cancelled) setLoadError(true)
          })
      }
      return () => {
        cancelled = true
      }
    }

    const loader = new Image()
    loader.referrerPolicy = 'no-referrer'
    loader.onload = () => {
      if (!cancelled && !originalRequestedRef.current) {
        setDisplaySrc(highResUrl)
        setStage('highres')
        setLoadError(false)
      }
    }
    loader.onerror = async () => {
      if (cancelled) return
      if (accessToken) {
        try {
          const fresh = await refreshThumbnailLink(item.id, accessToken)
          const freshHigh = getResizedThumbnailUrl(fresh, 2400)
          if (fresh && freshHigh && !cancelled) {
            onThumbnailRefreshed(item.id, fresh)
            setDisplaySrc(freshHigh)
            setStage('highres')
            setLoadError(false)
            return
          }
        } catch {
          // Fallback below
        }
      }
      if (!cancelled && isNative && accessToken) {
        void loadOriginalBlob()
      } else if (!cancelled && !cachedThumb) {
        setLoadError(true)
      }
    }
    loader.src = highResUrl

    return () => {
      cancelled = true
    }
  }, [
    accessToken,
    cachedThumb,
    highResUrl,
    isDemoMode,
    isGif,
    isLargeGif,
    isNative,
    item.id,
    loadOriginalBlob,
    onThumbnailRefreshed,
  ])

  // Preload previous 1 and next 2 photos at =s2400
  useEffect(() => {
    if (isDemoMode) return
    const preloaded: HTMLImageElement[] = []
    for (const neighbor of preloadItems) {
      if (neighbor.kind !== 'photo') continue
      const url = getResizedThumbnailUrl(neighbor.thumbnailLink, 2400)
      if (!url) continue
      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      img.src = url
      preloaded.push(img)
    }
    return () => {
      preloaded.length = 0
    }
  }, [isDemoMode, preloadItems])

  const clampScale = (next: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, next))

  const maybeUpgradeOriginalForZoom = (nextScale: number) => {
    if (nextScale > 1.25 && isNative && stage !== 'original' && !isLoadingOriginal) {
      void loadOriginalBlob()
    }
  }

  const handleZoomBy = (delta: number) => {
    setScale((prev) => {
      const next = clampScale(Number((prev + delta).toFixed(2)))
      if (next <= 1) setOffset({ x: 0, y: 0 })
      maybeUpgradeOriginalForZoom(next)
      return next
    })
  }

  const resetZoom = () => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const step = e.deltaY < 0 ? 0.35 : -0.35
    handleZoomBy(step)
  }

  const handleDoubleClick = () => {
    if (scale > 1.05) {
      resetZoom()
    } else {
      setScale(2.25)
      maybeUpgradeOriginalForZoom(2.25)
    }
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return // Handled by touch listeners for pinch + swipe
    if (scale <= 1) return
    e.preventDefault()
    setIsDragging(true)
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setOffset({ x: dragStartRef.current.ox + dx, y: dragStartRef.current.oy + dy })
  }

  const handlePointerUp = () => {
    setIsDragging(false)
    dragStartRef.current = null
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      )
      pinchStartRef.current = { dist, scale }
      swipeStartRef.current = null
    } else if (e.touches.length === 1) {
      const t = e.touches[0]
      if (scale > 1) {
        dragStartRef.current = { x: t.clientX, y: t.clientY, ox: offset.x, oy: offset.y }
      } else {
        swipeStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() }
      }
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      )
      const ratio = dist / Math.max(1, pinchStartRef.current.dist)
      const next = clampScale(pinchStartRef.current.scale * ratio)
      setScale(next)
      if (next <= 1) setOffset({ x: 0, y: 0 })
      maybeUpgradeOriginalForZoom(next)
    } else if (e.touches.length === 1 && scale > 1 && dragStartRef.current) {
      const t = e.touches[0]
      setOffset({
        x: dragStartRef.current.ox + (t.clientX - dragStartRef.current.x),
        y: dragStartRef.current.oy + (t.clientY - dragStartRef.current.y),
      })
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null
    }
    if (e.touches.length === 0) {
      dragStartRef.current = null
      if (swipeStartRef.current && scale <= 1.02 && e.changedTouches.length === 1) {
        const endTouch = e.changedTouches[0]
        const dx = endTouch.clientX - swipeStartRef.current.x
        const dy = endTouch.clientY - swipeStartRef.current.y
        const dt = Date.now() - swipeStartRef.current.time
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 650) {
          if (dx < 0 && hasNext) onNext()
          else if (dx > 0 && hasPrev) onPrev()
        }
      }
      swipeStartRef.current = null
    }
  }

  const formatLabel = getFormatBadgeLabel(item)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Main interactive viewport */}
      <div
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden px-12 py-4 touch-none ${
          scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        {!loadError && displaySrc ? (
          <div
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
              transition: isDragging ? 'none' : 'transform 140ms ease-out',
            }}
            className={`relative flex max-h-full max-w-full items-center justify-center rounded-md ${
              checkerboard && canShowCheckerboard ? 'bg-checkerboard p-1' : ''
            }`}
          >
            <img
              src={displaySrc}
              alt={item.name}
              draggable={false}
              referrerPolicy="no-referrer"
              className="max-h-[calc(100dvh-11.5rem)] max-w-[calc(100vw-6rem)] object-contain shadow-2xl"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-neutral-400">
            <ImageOff className="h-10 w-10 opacity-70" />
            <p className="text-sm">이미지를 표시할 수 없습니다.</p>
            <p className="text-xs text-neutral-500">{item.name}</p>
          </div>
        )}
      </div>

      {/* Floating bottom-center Photo controls bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-xs text-neutral-200 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleZoomBy(-0.5)}
            disabled={scale <= MIN_SCALE}
            className="rounded-full p-1 transition hover:bg-white/15 disabled:opacity-35"
            title="축소"
            aria-label="축소"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[3rem] text-center text-[11px] font-medium tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoomBy(0.5)}
            disabled={scale >= MAX_SCALE}
            className="rounded-full p-1 transition hover:bg-white/15 disabled:opacity-35"
            title="확대"
            aria-label="확대"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          {scale > 1.02 && (
            <button
              type="button"
              onClick={resetZoom}
              className="rounded-full p-1 transition hover:bg-white/15"
              title="배율 초기화"
              aria-label="배율 초기화"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          <div className="mx-1 h-3.5 w-px bg-white/15" />

          {/* Transparency checkerboard toggle for PNG / WebP / SVG */}
          {canShowCheckerboard && (
            <button
              id="btn-toggle-checkerboard"
              type="button"
              onClick={() => setCheckerboard((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                checkerboard ? 'bg-sky-500/30 text-sky-200' : 'text-neutral-300 hover:bg-white/15'
              }`}
              title="투명 배경 체커보드 전환"
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">투명 배경</span>
            </button>
          )}

          {/* Original quality loader or Non-native format badge */}
          {!isNative ? (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-neutral-300"
              title="브라우저가 직접 렌더링하지 않는 포맷으로 Google Drive 고해상도 미리보기를 표시합니다."
            >
              {formatLabel} · 고해상도 미리보기
            </span>
          ) : stage === 'original' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <Sparkles className="h-3 w-3" />
              원본 화질
            </span>
          ) : (
            <button
              id="btn-load-original"
              type="button"
              disabled={isLoadingOriginal}
              onClick={() => void loadOriginalBlob()}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              {isLoadingOriginal ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>원본 로딩 중...</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3 w-3" />
                  <span>
                    {isLargeGif
                      ? `원본 GIF 재생 (${formatBytes(item.size)})`
                      : `원본 보기${item.size > 0 ? ` (${formatBytes(item.size)})` : ''}`}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
