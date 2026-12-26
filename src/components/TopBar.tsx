import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Cloud,
  CloudOff,
  Film,
  FolderOpen,
  History,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react'
import type { DensityOption, MediaTab, RecentFolderEntry, SyncStatus } from '../types/drive'
import type { ThemeMode } from '../hooks/useTheme'

interface TopBarProps {
  activeTab: MediaTab
  onTabChange: (tab: MediaTab) => void
  photoCount: number
  videoCount: number
  density: DensityOption
  onDensityChange: (density: DensityOption) => void
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenPicker: () => void
  recentFolders: RecentFolderEntry[]
  currentFolderId: string | null
  onSelectRecentFolder: (folder: RecentFolderEntry) => void
  syncStatus: SyncStatus
  onRetrySync: () => void
  isDemoMode: boolean
  onSignOut: () => void
}

const DENSITIES: DensityOption[] = [4, 6, 8]

export function TopBar({
  activeTab,
  onTabChange,
  photoCount,
  videoCount,
  density,
  onDensityChange,
  theme,
  onToggleTheme,
  onOpenPicker,
  recentFolders,
  currentFolderId,
  onSelectRecentFolder,
  syncStatus,
  onRetrySync,
  isDemoMode,
  onSignOut,
}: TopBarProps) {
  const [recentOpen, setRecentOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!recentOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setRecentOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [recentOpen])

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 px-3 backdrop-blur-md sm:px-4">
      {/* Left: Brand + Folder Picker + Recent */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border-subtle)]">
            <ImageIcon className="h-4 w-4" />
          </div>
          <span className="hidden text-sm font-semibold tracking-tight text-[var(--text-primary)] lg:inline">
            DriveFrame
          </span>
          {isDemoMode && (
            <span className="hidden rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-500 sm:inline">
              데모
            </span>
          )}
        </div>

        <button
          id="btn-pick-folder"
          type="button"
          onClick={onOpenPicker}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-hover)] active:scale-[0.98]"
        >
          <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{isDemoMode ? '루트 폴더' : '폴더 선택'}</span>
        </button>

        {!isDemoMode && recentFolders.length > 0 && (
          <div className="relative" ref={dropdownRef}>
            <button
              id="btn-recent-folders"
              type="button"
              onClick={() => setRecentOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-transparent px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              aria-expanded={recentOpen}
              title="최근 열어본 폴더"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden md:inline">최근 폴더</span>
            </button>

            {recentOpen && (
              <div className="absolute left-0 top-10 z-50 w-72 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl">
                <div className="border-b border-[var(--border-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--text-muted)]">
                  최근 열어본 폴더 (최대 10개)
                </div>
                <ul className="max-h-72 overflow-y-auto py-1">
                  {recentFolders.map((folder) => {
                    const isActive = folder.id === currentFolderId
                    return (
                      <li key={folder.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRecentFolder(folder)
                            setRecentOpen(false)
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-[var(--bg-surface)] ${
                            isActive
                              ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="truncate">{folder.name}</span>
                          {isActive && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center: Photo / Video Tabs */}
      <nav
        aria-label="미디어 종류 탭"
        className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
      >
        <button
          id="tab-photos"
          type="button"
          onClick={() => onTabChange('photos')}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition sm:px-3 ${
            activeTab === 'photos'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>사진</span>
          <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.2 text-[11px] tabular-nums text-[var(--text-muted)]">
            {photoCount}
          </span>
        </button>

        <button
          id="tab-videos"
          type="button"
          onClick={() => onTabChange('videos')}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition sm:px-3 ${
            activeTab === 'videos'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          <span>동영상</span>
          <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.2 text-[11px] tabular-nums text-[var(--text-muted)]">
            {videoCount}
          </span>
        </button>
      </nav>

      {/* Right: Density (4 / 6 / 8) + Sync + Theme + Sign out */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div
          role="group"
          aria-label="한 화면 표시 개수"
          className="hidden items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 sm:flex"
        >
          {DENSITIES.map((d) => (
            <button
              key={d}
              id={`btn-density-${d}`}
              type="button"
              onClick={() => onDensityChange(d)}
              className={`h-7 min-w-[2.1rem] rounded-md px-2 text-xs font-medium tabular-nums transition ${
                density === d
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title={`한 화면에 ${d}장 보기`}
            >
              {d}장
            </button>
          ))}
        </div>

        {/* Sync Status Indicator */}
        {!isDemoMode && (
          <button
            type="button"
            onClick={syncStatus === 'error' ? onRetrySync : undefined}
            className={`hidden h-8 items-center gap-1 rounded-lg px-2 text-[11px] md:inline-flex ${
              syncStatus === 'error'
                ? 'cursor-pointer bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                : 'cursor-default text-[var(--text-muted)]'
            }`}
            title={
              syncStatus === 'syncing'
                ? 'Google Drive appData 동기화 중...'
                : syncStatus === 'synced'
                  ? 'Google Drive appData에 동기화됨'
                  : syncStatus === 'error'
                    ? '동기화 실패 — 클릭하여 재시도'
                    : '로컬 캐시 대기'
            }
          >
            {syncStatus === 'syncing' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
            ) : syncStatus === 'error' ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : syncStatus === 'synced' ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <CloudOff className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        <button
          id="btn-toggle-theme"
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
          aria-label="테마 전환"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          id="btn-sign-out"
          type="button"
          onClick={onSignOut}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          title={isDemoMode ? '데모 종료' : '로그아웃'}
          aria-label={isDemoMode ? '데모 종료' : '로그아웃'}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
