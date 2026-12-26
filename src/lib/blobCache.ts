interface CacheEntry {
  url: string
  bytes: number
}

/**
 * LRU Blob URL cache that revokes object URLs on eviction to avoid memory leaks
 * when users browse large high-resolution folders.
 */
class BlobUrlCache {
  private map = new Map<string, CacheEntry>()
  private totalBytes = 0
  private readonly maxItems: number
  private readonly maxBytes: number
  private inflight = new Map<string, Promise<string>>()

  constructor(maxItems = 24, maxBytes = 180 * 1024 * 1024) {
    this.maxItems = maxItems
    this.maxBytes = maxBytes
  }

  get(key: string): string | undefined {
    const entry = this.map.get(key)
    if (!entry) return undefined
    // Refresh LRU recency
    this.map.delete(key)
    this.map.set(key, entry)
    return entry.url
  }

  async getOrLoad(key: string, loader: () => Promise<Blob>): Promise<string> {
    const existing = this.get(key)
    if (existing) return existing

    const pending = this.inflight.get(key)
    if (pending) return pending

    const promise = loader()
      .then((blob) => {
        const url = URL.createObjectURL(blob)
        this.set(key, url, blob.size)
        return url
      })
      .finally(() => {
        this.inflight.delete(key)
      })

    this.inflight.set(key, promise)
    return promise
  }

  private set(key: string, url: string, bytes: number): void {
    const prev = this.map.get(key)
    if (prev) {
      URL.revokeObjectURL(prev.url)
      this.totalBytes -= prev.bytes
      this.map.delete(key)
    }

    this.map.set(key, { url, bytes })
    this.totalBytes += bytes

    while (this.map.size > this.maxItems || (this.totalBytes > this.maxBytes && this.map.size > 1)) {
      const oldestKey = this.map.keys().next().value
      if (!oldestKey) break
      const oldest = this.map.get(oldestKey)
      if (oldest) {
        URL.revokeObjectURL(oldest.url)
        this.totalBytes -= oldest.bytes
      }
      this.map.delete(oldestKey)
    }
  }

  clear(): void {
    for (const entry of this.map.values()) {
      URL.revokeObjectURL(entry.url)
    }
    this.map.clear()
    this.inflight.clear()
    this.totalBytes = 0
  }
}

export const mediaBlobCache = new BlobUrlCache()
