import { DriveAuthError, notifyUnauthorized } from './googleAuth'
import type { AppDataPayload, RecentFolderEntry } from '../types/drive'

const APPDATA_FILENAME = 'driveframe-state-v1.json'
const LOCAL_MIRROR_KEY = 'driveframe_appdata_mirror_v1'
const MAX_RECENT_FOLDERS = 10

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'

export function createEmptyAppData(): AppDataPayload {
  return {
    version: 1,
    favorites: [],
    recentFolders: [],
    updatedAt: new Date(0).toISOString(),
  }
}

export function loadLocalAppDataMirror(): AppDataPayload {
  try {
    const raw = localStorage.getItem(LOCAL_MIRROR_KEY)
    if (!raw) return createEmptyAppData()
    const parsed = JSON.parse(raw) as Partial<AppDataPayload>
    return {
      version: 1,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((x) => typeof x === 'string') : [],
      recentFolders: Array.isArray(parsed.recentFolders)
        ? parsed.recentFolders
            .filter((f): f is RecentFolderEntry => Boolean(f && typeof f.id === 'string' && typeof f.name === 'string'))
            .slice(0, MAX_RECENT_FOLDERS)
        : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    }
  } catch {
    return createEmptyAppData()
  }
}

export function saveLocalAppDataMirror(payload: AppDataPayload): void {
  try {
    localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota issues
  }
}

export function mergeRecentFolders(
  remote: RecentFolderEntry[],
  localAdditions: RecentFolderEntry[],
): RecentFolderEntry[] {
  const byId = new Map<string, RecentFolderEntry>()
  for (const item of [...remote, ...localAdditions]) {
    const prev = byId.get(item.id)
    if (!prev || Date.parse(item.accessedAt) >= Date.parse(prev.accessedAt)) {
      byId.set(item.id, item)
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => (Date.parse(b.accessedAt) || 0) - (Date.parse(a.accessedAt) || 0))
    .slice(0, MAX_RECENT_FOLDERS)
}

async function findAppDataFileId(accessToken: string): Promise<string | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${APPDATA_FILENAME}' and trashed = false`,
    fields: 'files(id,name,modifiedTime)',
    pageSize: '1',
  })

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (res.status === 401) {
    notifyUnauthorized()
    throw new DriveAuthError('appData 동기화 중 인증이 만료되었습니다.', 401)
  }

  if (!res.ok) {
    throw new Error(`appData 파일 조회 실패 (HTTP ${res.status})`)
  }

  const data = (await res.json()) as { files?: Array<{ id: string }> }
  return data.files && data.files.length > 0 ? data.files[0].id : null
}

export async function fetchRemoteAppData(
  accessToken: string,
): Promise<{ fileId: string | null; data: AppDataPayload }> {
  const fileId = await findAppDataFileId(accessToken)
  if (!fileId) {
    return { fileId: null, data: createEmptyAppData() }
  }

  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (res.status === 401) {
    notifyUnauthorized()
    throw new DriveAuthError('appData 읽기 중 인증이 만료되었습니다.', 401)
  }

  if (!res.ok) {
    throw new Error(`appData 내용 조회 실패 (HTTP ${res.status})`)
  }

  try {
    const parsed = (await res.json()) as Partial<AppDataPayload>
    return {
      fileId,
      data: {
        version: 1,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        recentFolders: Array.isArray(parsed.recentFolders)
          ? parsed.recentFolders.slice(0, MAX_RECENT_FOLDERS)
          : [],
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      },
    }
  } catch {
    return { fileId, data: createEmptyAppData() }
  }
}

async function createRemoteAppData(
  accessToken: string,
  payload: AppDataPayload,
): Promise<string> {
  const boundary = '-------driveframe-appdata-boundary'
  const metadata = {
    name: APPDATA_FILENAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  }

  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(payload),
    `--${boundary}--`,
  ].join('\r\n')

  const res = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  })

  if (res.status === 401) {
    notifyUnauthorized()
    throw new DriveAuthError('appData 생성 중 인증이 만료되었습니다.', 401)
  }

  if (!res.ok) {
    throw new Error(`appData 저장 실패 (HTTP ${res.status})`)
  }

  const created = (await res.json()) as { id: string }
  return created.id
}

async function updateRemoteAppData(
  accessToken: string,
  fileId: string,
  payload: AppDataPayload,
): Promise<void> {
  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=media`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(payload),
    },
  )

  if (res.status === 401) {
    notifyUnauthorized()
    throw new DriveAuthError('appData 업데이트 중 인증이 만료되었습니다.', 401)
  }

  if (!res.ok) {
    throw new Error(`appData 업데이트 실패 (HTTP ${res.status})`)
  }
}

export interface PendingAppDataDelta {
  addedFavorites: Set<string>
  removedFavorites: Set<string>
  touchedFolders: RecentFolderEntry[]
}

/**
 * Multi-tab conflict-safe sync:
 * Reads the latest remote JSON before writing, merges Set deltas & recent folders, then persists.
 */
export async function syncMergedAppData(
  accessToken: string,
  delta: PendingAppDataDelta,
): Promise<AppDataPayload> {
  const { fileId, data: remote } = await fetchRemoteAppData(accessToken)
  const mergedFavs = new Set<string>(remote.favorites)

  for (const id of delta.addedFavorites) mergedFavs.add(id)
  for (const id of delta.removedFavorites) mergedFavs.delete(id)

  const mergedPayload: AppDataPayload = {
    version: 1,
    favorites: Array.from(mergedFavs),
    recentFolders: mergeRecentFolders(remote.recentFolders, delta.touchedFolders),
    updatedAt: new Date().toISOString(),
  }

  if (fileId) {
    await updateRemoteAppData(accessToken, fileId, mergedPayload)
  } else {
    await createRemoteAppData(accessToken, mergedPayload)
  }

  saveLocalAppDataMirror(mergedPayload)
  return mergedPayload
}
