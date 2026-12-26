import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'

interface ReauthBannerProps {
  isRenewing: boolean
  message?: string | null
  onSilentRenew: () => void
  onPopupRenew: () => void
}

export function ReauthBanner({
  isRenewing,
  message,
  onSilentRenew,
  onPopupRenew,
}: ReauthBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 dark:text-amber-200"
    >
      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>
          {message ||
            'Google 인증 토큰(1시간)이 만료되었습니다. 현재 보고 있던 폴더와 위치는 유지되며 재인증 후 즉시 이어집니다.'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isRenewing}
          onClick={onSilentRenew}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/15 px-2.5 text-xs font-medium text-amber-800 transition hover:bg-amber-500/25 disabled:opacity-50 dark:text-amber-200"
        >
          {isRenewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          자동 갱신 시도
        </button>
        <button
          type="button"
          disabled={isRenewing}
          onClick={onPopupRenew}
          className="inline-flex h-7 items-center rounded-md bg-amber-500 px-3 text-xs font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:opacity-50"
        >
          다시 로그인
        </button>
      </div>
    </div>
  )
}
