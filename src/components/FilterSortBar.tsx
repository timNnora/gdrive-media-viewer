import { ArrowDownNarrowWide, ArrowUpNarrowWide, Loader2, Search, Star, X } from 'lucide-react'
import type { DensityOption, MediaTab, SortDirection, SortKey } from '../types/drive'

interface FilterSortBarProps {
  activeTab: MediaTab
  searchQuery: string
  onSearchChange: (q: string) => void
  favoritesOnly: boolean
  onToggleFavoritesOnly: () => void
  favoriteCountInTab: number
  sortKey: SortKey
  onSortKeyChange: (key: SortKey) => void
  sortDirection: SortDirection
  onToggleSortDirection: () => void
  visibleCount: number
  totalTabCount: number
  isBackgroundLoading: boolean
  loadedTotalCount: number
  density: DensityOption
  onDensityChange: (d: DensityOption) => void
}

export function FilterSortBar({
  activeTab,
  searchQuery,
  onSearchChange,
  favoritesOnly,
  onToggleFavoritesOnly,
  favoriteCountInTab,
  sortKey,
  onSortKeyChange,
  sortDirection,
  onToggleSortDirection,
  visibleCount,
  totalTabCount,
  isBackgroundLoading,
  loadedTotalCount,
  density,
  onDensityChange,
}: FilterSortBarProps) {
  const sortOptions: Array<{ value: SortKey; label: string }> =
    activeTab === 'photos'
      ? [
          { value: 'name', label: '이름순 (자연 정렬)' },
          { value: 'capturedTime', label: '촬영일순 (EXIF)' },
          { value: 'modifiedTime', label: '수정일순' },
          { value: 'size', label: '파일 크기순' },
        ]
      : [
          { value: 'name', label: '이름순 (자연 정렬)' },
          { value: 'duration', label: '재생 시간순' },
          { value: 'modifiedTime', label: '수정일순' },
          { value: 'size', label: '파일 크기순' },
        ]

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 sm:px-4">
      {/* Left: Search + Favorites filter */}
      <div className="flex flex-1 items-center gap-2 min-w-[220px]">
        <div className="relative flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="input-search-filename"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="파일명 검색..."
            className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="검색어 지우기"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          id="btn-favorites-only"
          type="button"
          onClick={onToggleFavoritesOnly}
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
            favoritesOnly
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={favoritesOnly}
        >
          <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
          <span>즐겨찾기만</span>
          <span className="tabular-nums opacity-75">{favoriteCountInTab}</span>
        </button>

        {/* Mobile density switcher */}
        <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 sm:hidden">
          {([4, 6, 8] as DensityOption[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDensityChange(d)}
              className={`h-6 rounded px-1.5 text-[11px] font-medium tabular-nums ${
                density === d
                  ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Count status + Background pagination pill + Sort controls */}
      <div className="flex items-center gap-2">
        {isBackgroundLoading && (
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>목록 수집 중 ({loadedTotalCount.toLocaleString()}건)</span>
          </div>
        )}

        <span className="hidden text-xs tabular-nums text-[var(--text-muted)] sm:inline">
          {visibleCount === totalTabCount
            ? `${totalTabCount.toLocaleString()}개`
            : `${visibleCount.toLocaleString()} / ${totalTabCount.toLocaleString()}개`}
        </span>

        <div className="flex items-center gap-1">
          <select
            id="select-sort-key"
            aria-label="정렬 기준"
            value={sortKey}
            onChange={(e) => onSortKeyChange(e.target.value as SortKey)}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            id="btn-sort-direction"
            type="button"
            onClick={onToggleSortDirection}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            title={sortDirection === 'asc' ? '오름차순 (클릭하여 내림차순)' : '내림차순 (클릭하여 오름차순)'}
            aria-label="정렬 방향 전환"
          >
            {sortDirection === 'asc' ? (
              <ArrowUpNarrowWide className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownNarrowWide className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
