import { ExternalLink, Film, Play } from 'lucide-react'
import { formatBytes, formatDuration, getDriveVideoPreviewUrl } from '../lib/format'
import type { DriveMediaItem } from '../types/drive'

interface VideoLightboxProps {
  item: DriveMediaItem
  isDemoMode: boolean
}

export function VideoLightbox({ item, isDemoMode }: VideoLightboxProps) {
  const previewUrl = getDriveVideoPreviewUrl(item.id)
  const durationLabel = formatDuration(item.videoMediaMetadata?.durationMillis)
  const resolution =
    item.videoMediaMetadata?.width && item.videoMediaMetadata?.height
      ? `${item.videoMediaMetadata.width}×${item.videoMediaMetadata.height}`
      : null

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-14 py-4">
      <div className="relative flex aspect-video max-h-[calc(100dvh-13.5rem)] w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black shadow-2xl">
        {isDemoMode ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
            {item.demoUrl && (
              <img
                src={item.demoUrl}
                alt={item.name}
                className="absolute inset-0 h-full w-full object-contain opacity-35 blur-[2px]"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-black/80 px-6 py-5 text-center backdrop-blur-md">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500/20 text-sky-400">
                <Play className="ml-0.5 h-7 w-7 fill-sky-400" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">Google Drive 스트리밍 플레이어 미리보기 (데모)</p>
                <p className="max-w-md text-xs leading-relaxed text-neutral-300">
                  실제 Google 계정 연결 시 이 영역에 Google Drive 공식 미리보기 iframe(
                  <code className="text-sky-300">/file/d/&#123;id&#125;/preview</code>)이 로드되어
                  대용량 MP4·MOV·MKV 영상이 즉시 스트리밍됩니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-neutral-400">
                {resolution && <span>{resolution}</span>}
                {durationLabel && <span>· {durationLabel}</span>}
                {item.size > 0 && <span>· {formatBytes(item.size)}</span>}
              </div>
            </div>
          </div>
        ) : (
          <iframe
            key={item.id}
            src={previewUrl}
            title={item.name}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="h-full w-full border-0"
          />
        )}
      </div>

      {/* Fallback & cookie/account notice */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <Film className="h-3.5 w-3.5 text-neutral-500" />
          {[resolution, durationLabel, item.size > 0 ? formatBytes(item.size) : null]
            .filter(Boolean)
            .join(' · ') || item.mimeType}
        </span>
        {!isDemoMode && item.webViewLink && (
          <>
            <span className="text-neutral-600">|</span>
            <span>다중 계정·쿠키 차단으로 재생이 안 되면</span>
            <a
              href={item.webViewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300 hover:underline"
            >
              <span>Google Drive 새 탭에서 열기</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </>
        )}
      </div>
    </div>
  )
}
