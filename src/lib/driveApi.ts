import { mediaBlobCache } from './blobCache'
import { DriveAuthError, notifyUnauthorized } from './googleAuth'
import type { DriveFolder, DriveMediaItem } from '../types/drive'

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'

const MEDIA_LIST_FIELDS =
  'nextPageToken,files(id,name,mimeType,size,modifiedTime,createdTime,thumbnailLink,webViewLink,imageMediaMetadata(width,height,time),videoMediaMetadata(width,height,durationMillis))'

interface RawDriveFile {
  id: string
  name: string
  mimeType: string
  size?: string
  modifiedTime?: string
  createdTime?: string
  thumbnailLink?: string
  webViewLink?: string
  imageMediaMetadata?: {
    width?: number
    height?: number
    time?: string
  }
  videoMediaMetadata?: {
    width?: number
    height?: number
    durationMillis?: string
  }
}

async function driveFetchJson<T>(
  path: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${DRIVE_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  if (response.status === 401) {
    notifyUnauthorized()
    throw new DriveAuthError('Google Drive 인증이 만료되었습니다. 재인증 후 계속할 수 있습니다.', 401)
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`
    try {
      const errJson = (await response.json()) as { error?: { message?: string } }
      if (errJson.error?.message) detail = errJson.error.message
    } catch {
      // ignore non-json error body
    }
    throw new Error(`Google Drive API 오류: ${detail}`)
  }

  return (await response.json()) as T
}

function escapeQueryLiteral(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

function mapRawFileToMediaItem(file: RawDriveFile): DriveMediaItem {
  const isVideo = file.mimeType.startsWith('video/')
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    kind: isVideo ? 'video' : 'photo',
    size: file.size ? Number(file.size) || 0 : 0,
    modifiedTime: file.modifiedTime || file.createdTime || new Date(0).toISOString(),
    createdTime: file.createdTime,
    thumbnailLink: file.thumbnailLink,
    webViewLink: file.webViewLink || `https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`,
    imageMediaMetadata: file.imageMediaMetadata,
    videoMediaMetadata: file.videoMediaMetadata,
  }
}

export async function getFolderMetadata(
  folderId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<DriveFolder> {
  const params = new URLSearchParams({
    fields: 'id,name,parents,driveId',
    supportsAllDrives: 'true',
  })
  return driveFetchJson<DriveFolder>(`/files/${encodeURIComponent(folderId)}?${params.toString()}`, accessToken, signal)
}

export async function listSubfolders(
  folderId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<DriveFolder[]> {
  const escaped = escapeQueryLiteral(folderId)
  const q = `'${escaped}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  const folders: DriveFolder[] = []
  let pageToken: string | undefined

  do {
    const params = new URLSearchParams({
      q,
      fields: 'nextPageToken,files(id,name,parents,driveId)',
      pageSize: '200',
      orderBy: 'name_natural',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    })
    if (pageToken) params.set('pageToken', pageToken)

    const data = await driveFetchJson<{
      files?: DriveFolder[]
      nextPageToken?: string
    }>(`/files?${params.toString()}`, accessToken, signal)

    if (data.files) folders.push(...data.files)
    pageToken = data.nextPageToken
  } while (pageToken)

  return folders
}

export interface MediaPageResult {
  items: DriveMediaItem[]
  nextPageToken?: string
}

/**
 * Fetches one page (up to 1,000 items) of combined images & videos inside a folder.
 * Supports Shared Drives and Shared with me items.
 */
export async function listFolderMediaPage(
  folderId: string,
  accessToken: string,
  pageToken?: string,
  signal?: AbortSignal,
  pageSize = 1000,
): Promise<MediaPageResult> {
  const escaped = escapeQueryLiteral(folderId)
  const q = `'${escaped}' in parents and (mimeType contains 'image/' or mimeType contains 'video/') and trashed = false`

  const params = new URLSearchParams({
    q,
    fields: MEDIA_LIST_FIELDS,
    pageSize: String(pageSize),
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  })
  if (pageToken) params.set('pageToken', pageToken)

  const data = await driveFetchJson<{
    files?: RawDriveFile[]
    nextPageToken?: string
  }>(`/files?${params.toString()}`, accessToken, signal)

  return {
    items: (data.files || []).map(mapRawFileToMediaItem),
    nextPageToken: data.nextPageToken,
  }
}

/**
 * Re-fetches a fresh short-lived thumbnailLink when an existing thumbnail returns 403/expired.
 */
export async function refreshThumbnailLink(
  fileId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<string | undefined> {
  const params = new URLSearchParams({
    fields: 'thumbnailLink',
    supportsAllDrives: 'true',
  })
  const data = await driveFetchJson<{ thumbnailLink?: string }>(
    `/files/${encodeURIComponent(fileId)}?${params.toString()}`,
    accessToken,
    signal,
  )
  return data.thumbnailLink
}

/**
 * Fetches raw file bytes via alt=media with Bearer authorization and caches the Blob URL in an LRU cache.
 */
export async function fetchOriginalMediaBlobUrl(
  fileId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<string> {
  return mediaBlobCache.getOrLoad(`media:${fileId}`, async () => {
    const response = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal,
      },
    )

    if (response.status === 401) {
      notifyUnauthorized()
      throw new DriveAuthError('Google Drive 인증이 만료되었습니다.', 401)
    }

    if (!response.ok) {
      throw new Error(`원본 미디어 로드 실패 (HTTP ${response.status})`)
    }

    return response.blob()
  })
}
