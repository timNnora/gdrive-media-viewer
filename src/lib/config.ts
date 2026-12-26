import type { GoogleConfig } from '../types/drive'

const STORAGE_KEY = 'driveframe_google_config_v1'

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
].join(' ')

export function getGoogleConfig(): GoogleConfig {
  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''
  const envApiKey = (import.meta.env.VITE_GOOGLE_API_KEY as string | undefined)?.trim() || ''
  const envAppId = (import.meta.env.VITE_GOOGLE_APP_ID as string | undefined)?.trim() || ''

  if (envClientId && envApiKey) {
    return {
      clientId: envClientId,
      apiKey: envApiKey,
      appId: envAppId || extractAppIdFromClientId(envClientId),
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GoogleConfig>
      const clientId = (parsed.clientId || envClientId).trim()
      const apiKey = (parsed.apiKey || envApiKey).trim()
      const appId = (parsed.appId || envAppId || extractAppIdFromClientId(clientId)).trim()
      return { clientId, apiKey, appId }
    }
  } catch {
    // Ignore malformed localStorage config
  }

  return {
    clientId: envClientId,
    apiKey: envApiKey,
    appId: envAppId || extractAppIdFromClientId(envClientId),
  }
}

export function saveLocalGoogleConfig(config: GoogleConfig): void {
  const normalized: GoogleConfig = {
    clientId: config.clientId.trim(),
    apiKey: config.apiKey.trim(),
    appId: config.appId.trim() || extractAppIdFromClientId(config.clientId.trim()),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
}

export function hasValidGoogleConfig(config: GoogleConfig): boolean {
  return Boolean(config.clientId && config.apiKey)
}

function extractAppIdFromClientId(clientId: string): string {
  const match = clientId.match(/^(\d+)-/)
  return match ? match[1] : ''
}
