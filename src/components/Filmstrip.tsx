import { memo, useEffect, useRef } from 'react'
import { Film, Star } from 'lucide-react'
import { getResizedThumbnailUrl } from '../lib/format'
import type { DriveMediaItem } from '../types/drive'

interface FilmstripProps {
  items: DriveMediaItem[]
  activeIndex: number
  favorites: Set<string>
  onSelectIndex: (index: number) => void
}

export const Filmstrip = memo(function Filmstrip({
  items,
  activeIndex,
  favorites,
  onSelectIndex,
}: FilmstripProps) {
  const activeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    })
  }, [activeIndex])

  if (items.length <= 1) return null

  // For massive folders (e.g. 2,000+ items), window the filmstrip cleanly around the active item
  const WINDOW_RADIUS = 45
  const start = Math.max(0, activeIndex - WINDOW_RADIUS)
  const end = Math.min(items.length, activeIndex + WINDOW_RADIUS + 1)
  const slice = items.slice(start, end)

  return (
    <div className="shrink-0 border-t border-white/10 bg-black/70 px-3 py-2 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
        {start > 0 && (
          <span className="shrink-0 px-2 text-[11px] tabular-nums text-neutral-400">
            +{start}
          </span>
        )}
        {slice.map((item, offset) => {
          const index = start + offset
          const isActive = index === activeIndex
          const isFav = favorites.has(item.id)
          const thumbSrc = item.demoUrl || getResizedThumbnailUrl(item.thumbnailLink, 200)

          return (
            <button
              key={item.id}
              ref={isActive ? activeBtnRef : null}
              type="button"
              onClick={() => onSelectIndex(index)}
              title={item.name}
              aria-label={item.name}
              className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border transition ${
                isActive
                  ? 'border-sky-400 ring-2 ring-sky-400/40'
                  : 'border-white/10 opacity-60 hover:border-white/30 hover:opacity-100'
              } bg-neutral-900`}
            >
              {thumbSrc ? (
                <img
                  src={thumbSrc}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain p-0.5"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-neutral-500">
                  <Film className="h-4 w-4" />
                </div>
              )}

              {isFav && (
                <Star className="absolute right-0.5 top-0.5 h-2.5 w-2.5 fill-amber-400 text-amber-400 drop-shadow" />
              )}
              {item.kind === 'video' && (
                <span className="absolute bottom-0.5 left-0.5 rounded bg-black/75 px-1 text-[9px] font-medium text-neutral-200">
                  VID
                </span>
              )}
            </button>
          )
        })}
        {end < items.length && (
          <span className="shrink-0 px-2 text-[11px] tabular-nums text-neutral-400">
            +{items.length - end}
          </span>
        )}
      </div>
    </div>
  )
})
