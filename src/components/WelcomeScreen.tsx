import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  FolderOpen,
  History,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Moon,
  Play,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import type { ThemeMode } from '../hooks/useTheme'
import { hasValidGoogleConfig, saveLocalGoogleConfig } from '../lib/config'
import type { GoogleConfig, RecentFolderEntry } from '../types/drive'

interface WelcomeScreenProps {
  config: GoogleConfig
  onConfigSaved: (next: GoogleConfig) => void
  isSignedIn: boolean
  isAuthenticating: boolean
  authError: string | null
  pendingUrlFolderId: string | null
  recentFolders: RecentFolderEntry[]
  theme: ThemeMode
  onToggleTheme: () => void
  onSignIn: () => void
  onOpenPicker: () => void
  onSelectRecentFolder: (folder: RecentFolderEntry) => void
  onEnterDemoMode: () => void
}

export function WelcomeScreen({
  config,
  onConfigSaved,
  isSignedIn,
  isAuthenticating,
  authError,
  pendingUrlFolderId,
  recentFolders,
  theme,
  onToggleTheme,
  onSignIn,
  onOpenPicker,
  onSelectRecentFolder,
  onEnterDemoMode,
}: WelcomeScreenProps) {
  const configured = hasValidGoogleConfig(config)
  const [showConfigForm, setShowConfigForm] = useState(!configured)
  const [clientId, setClientId] = useState(config.clientId)
  const [apiKey, setApiKey] = useState(config.apiKey)
  const [appId, setAppId] = useState(config.appId)

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault()
    const next: GoogleConfig = {
      clientId: clientId.trim(),
      apiKey: apiKey.trim(),
      appId: appId.trim(),
    }
    saveLocalGoogleConfig(next)
    onConfigSaved(next)
    if (next.clientId && next.apiKey) {
      setShowConfigForm(false)
    }
  }

  return (
    <div className="relative flex min-h-full flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Minimal header */}
      <header className="flex h-14 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent)]">
            <ImageIcon className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight">DriveFrame</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          aria-label="테마 전환"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-10">
        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Google Drive 폴더의 사진과 동영상을
              <br />
              원본 비율 그대로 한눈에 감상하세요
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              별도 백엔드 없이 브라우저에서 Google Drive API v3와 직접 통신합니다. 한 화면 4·6·8장
              반응형 그리드, 사진·동영상 분리 탭, 고해상도 줌 라이트박스, 기기 간 즐겨찾기 동기화를
              지원합니다.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {!isSignedIn ? (
              <button
                id="btn-google-signin"
                type="button"
                disabled={!configured || isAuthenticating}
                onClick={onSignIn}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--text-primary)] px-5 text-sm font-semibold text-[var(--bg-canvas)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isAuthenticating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FolderOpen className="h-4 w-4" />
                )}
                <span>
                  {pendingUrlFolderId
                    ? 'Google 로그인 후 링크된 폴더 열기'
                    : 'Google 계정으로 로그인'}
                </span>
              </button>
            ) : (
              <button
                id="btn-welcome-pick-folder"
                type="button"
                onClick={onOpenPicker}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--text-primary)] px-5 text-sm font-semibold text-[var(--bg-canvas)] transition hover:opacity-90"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Google Drive 폴더 선택</span>
              </button>
            )}

            <button
              id="btn-enter-demo"
              type="button"
              onClick={onEnterDemoMode}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface)]"
            >
              <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>데모 폴더로 먼저 체험하기</span>
            </button>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
              {authError}
            </div>
          )}

          {/* Recent Folders quick resume */}
          {recentFolders.length > 0 && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <History className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>최근 열어본 폴더</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentFolders.slice(0, 6).map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => onSelectRecentFolder(folder)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-amber-500/90" />
                    <span className="max-w-[200px] truncate">{folder.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Scope transparency + GCP Credentials helper */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            <button
              type="button"
              onClick={() => setShowConfigForm((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  Google Cloud OAuth / Picker 설정{' '}
                  {configured ? (
                    <span className="ml-1 text-emerald-500">(연결 준비됨)</span>
                  ) : (
                    <span className="ml-1 text-amber-500">(Client ID · API Key 필요)</span>
                  )}
                </span>
              </span>
              {showConfigForm ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showConfigForm && (
              <form
                onSubmit={handleSaveConfig}
                className="space-y-3 border-t border-[var(--border-subtle)] px-4 py-4"
              >
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  프로젝트 루트의 <code className="text-[var(--text-secondary)]">.env</code> 파일에
                  설정하거나, 아래에 입력해 현재 브라우저에 저장할 수 있습니다. (요청 권한:{' '}
                  <code>drive.readonly</code> + <code>drive.appdata</code>)
                </p>

                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      OAuth 2.0 Client ID (VITE_GOOGLE_CLIENT_ID)
                    </span>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="123456789012-xxxx.apps.googleusercontent.com"
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Browser API Key (VITE_GOOGLE_API_KEY)
                    </span>
                    <input
                      type="text"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Project Number / App ID (선택, Client ID 앞부분 숫자 자동 추출)
                    </span>
                    <input
                      type="text"
                      value={appId}
                      onChange={(e) => setAppId(e.target.value)}
                      placeholder="123456789012"
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Access Token은 메모리에만 유지됩니다.
                  </span>
                  <button
                    type="submit"
                    className="h-8 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:opacity-90"
                  >
                    설정 저장
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
