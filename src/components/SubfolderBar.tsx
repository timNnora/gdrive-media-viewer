import { ChevronRight, Folder } from 'lucide-react'
import type { BreadcrumbItem, DriveFolder } from '../types/drive'

interface SubfolderBarProps {
  breadcrumbs: BreadcrumbItem[]
  subfolders: DriveFolder[]
  onNavigateFolder: (folderId: string) => void
}

export function SubfolderBar({ breadcrumbs, subfolders, onNavigateFolder }: SubfolderBarProps) {
  if (breadcrumbs.length === 0 && subfolders.length === 0) return null

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5 sm:px-4">
      {/* Breadcrumb navigation */}
      <nav aria-label="폴더 경로" className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1
          return (
            <div key={crumb.id} className="flex shrink-0 items-center gap-1">
              {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
              <button
                type="button"
                disabled={isLast}
                onClick={() => onNavigateFolder(crumb.id)}
                className={`max-w-[220px] truncate rounded px-1.5 py-0.5 text-xs transition sm:max-w-[360px] ${
                  isLast
                    ? 'cursor-default font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
                title={crumb.name}
              >
                {crumb.name}
              </button>
            </div>
          )
        })}
      </nav>

      {/* Compact subfolder chips separated from image grid */}
      {subfolders.length > 0 && (
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
          <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)]">하위 폴더</span>
          {subfolders.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onNavigateFolder(sub.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
              title={sub.name}
            >
              <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500/90" />
              <span className="max-w-[160px] truncate">{sub.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
