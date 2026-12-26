export type MediaKind = 'photo' | 'video'

export type MediaTab = 'photos' | 'videos'

export type DensityOption = 4 | 6 | 8

export type SortKey = 'name' | 'capturedTime' | 'modifiedTime' | 'size' | 'duration'

export type SortDirection = 'asc' | 'desc'

export interface DriveMediaItem {
  id: string
  name: string
  mimeType: string
  kind: MediaKind
  size: number
  modifiedTime: string
  createdTime?: string
  thumbnailLink?: string
  webViewLink?: string
  /** Demo mode direct preview / playback source */
  demoUrl?: string
  demoHighResUrl?: string
  demoVideoUrl?: string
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

export interface DriveFolder {
  id: string
  name: string
  parents?: string[]
  driveId?: string
}

export interface BreadcrumbItem {
  id: string
  name: string
}

export interface RecentFolderEntry {
  id: string
  name: string
  accessedAt: string
}

export interface AppDataPayload {
  version: 1
  favorites: string[]
  recentFolders: RecentFolderEntry[]
  updatedAt: string
}

export interface GoogleConfig {
  clientId: string
  apiKey: string
  appId: string
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'local-only'
