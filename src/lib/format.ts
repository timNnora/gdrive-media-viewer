import type { DriveMediaItem, SortDirection, SortKey } from '../types/drive'

export const GIF_AUTO_LOAD_LIMIT_BYTES = 20 * 1024 * 1024 // 20 MB

const naturalCollator = new Intl.Collator('ko', {
  numeric: true,
  sensitivity: 'base',
})

const BROWSER_NATIVE_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
  'image/bmp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
])

const TRANSPARENT_CAPABLE_MIMES = new Set([
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/gif',
  'image/avif',
])

export function isGifItem(item: DriveMediaItem): boolean {
  return item.mimeType.toLowerCase() === 'image/gif' || item.name.toLowerCase().endsWith('.gif')
}

export function isTransparentCapable(item: DriveMediaItem): boolean {
  if (TRANSPARENT_CAPABLE_MIMES.has(item.mimeType.toLowerCase())) return true
  const ext = getFileExtension(item.name)
  return ext === 'PNG' || ext === 'WEBP' || ext === 'SVG'
}

export function isBrowserNativeImage(item: DriveMediaItem): boolean {
  const mime = item.mimeType.toLowerCase()
  if (BROWSER_NATIVE_IMAGE_MIMES.has(mime)) return true
  return false
}

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.')
  if (idx === -1 || idx === name.length - 1) return ''
  return name.slice(idx + 1).toUpperCase()
}

export function getFormatBadgeLabel(item: DriveMediaItem): string {
  const ext = getFileExtension(item.name)
  if (ext) return ext
  const sub = item.mimeType.split('/')[1]
  return sub ? sub.toUpperCase() : 'MEDIA'
}

/**
 * Replaces Google Drive thumbnailLink size suffix (e.g. =s220, =w220-h220) with target max dimension.
 */
export function getResizedThumbnailUrl(thumbnailLink: string | undefined, size: number): string | undefined {
  if (!thumbnailLink) return undefined
  // Google usercontent URLs end with =s220, =s220-c, =w200-h200, etc.
  if (/=[swh]\d+[^&?]*$/.test(thumbnailLink)) {
    return thumbnailLink.replace(/=[swh]\d+[^&?]*$/, `=s${size}`)
  }
  if (/([?&])sz=w\d+/.test(thumbnailLink)) {
    return thumbnailLink.replace(/([?&])sz=w\d+/, `$1sz=w${size}`)
  }
  return thumbnailLink
}

export function formatDuration(durationMillis?: string | number): string | null {
  if (durationMillis === undefined || durationMillis === null || durationMillis === '') return null
  const ms = typeof durationMillis === 'number' ? durationMillis : Number(durationMillis)
  if (!Number.isFinite(ms) || ms <= 0) return null
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`
}

/**
 * Parses EXIF timestamp ("2024:08:15 14:32:10") or ISO-8601 fallback to epoch milliseconds.
 */
export function getCapturedTimestamp(item: DriveMediaItem): number {
  const exifTime = item.imageMediaMetadata?.time
  if (exifTime) {
    // EXIF format is typically "YYYY:MM:DD HH:MM:SS"
    const normalized = exifTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3').replace(' ', 'T')
    const parsed = Date.parse(normalized)
    if (Number.isFinite(parsed)) return parsed
  }
  const mod = Date.parse(item.modifiedTime)
  return Number.isFinite(mod) ? mod : 0
}

export function getDurationMillis(item: DriveMediaItem): number {
  const raw = item.videoMediaMetadata?.durationMillis
  if (!raw) return 0
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : 0
}

export function sortMediaItems(
  items: DriveMediaItem[],
  sortKey: SortKey,
  direction: SortDirection,
): DriveMediaItem[] {
  const dir = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    let cmp = 0
    switch (sortKey) {
      case 'name':
        cmp = naturalCollator.compare(a.name, b.name)
        break
      case 'capturedTime':
        cmp = getCapturedTimestamp(a) - getCapturedTimestamp(b)
        break
      case 'modifiedTime':
        cmp = (Date.parse(a.modifiedTime) || 0) - (Date.parse(b.modifiedTime) || 0)
        break
      case 'size':
        cmp = (a.size || 0) - (b.size || 0)
        break
      case 'duration':
        cmp = getDurationMillis(a) - getDurationMillis(b)
        break
    }
    if (cmp === 0) {
      return naturalCollator.compare(a.name, b.name)
    }
    return cmp * dir
  })
}

export function getDriveVideoPreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`
}
