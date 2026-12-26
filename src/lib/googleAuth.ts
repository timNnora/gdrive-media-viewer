import { GOOGLE_SCOPES } from './config'
import type { GoogleTokenClient, GoogleTokenResponse } from '../types/google'

export class DriveAuthError extends Error {
  readonly status: number

  constructor(message = 'Google 인증 토큰이 만료되었습니다.', status = 401) {
    super(message)
    this.name = 'DriveAuthError'
    this.status = status
  }
}

interface TokenState {
  accessToken: string | null
  expiresAt: number
}

const tokenState: TokenState = {
  accessToken: null,
  expiresAt: 0,
}

let cachedClientId: string | null = null
let tokenClient: GoogleTokenClient | null = null
let pendingResolve: ((token: string) => void) | null = null
let pendingReject: ((err: Error) => void) | null = null
const unauthorizedListeners = new Set<() => void>()

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

export function notifyUnauthorized(): void {
  tokenState.accessToken = null
  tokenState.expiresAt = 0
  for (const listener of unauthorizedListeners) {
    listener()
  }
}

export function getAccessToken(): string | null {
  if (!tokenState.accessToken) return null
  if (Date.now() >= tokenState.expiresAt - 15_000) {
    return null
  }
  return tokenState.accessToken
}

export function isTokenExpiringSoon(): boolean {
  if (!tokenState.accessToken) return true
  return Date.now() >= tokenState.expiresAt - 120_000
}

export function clearAccessToken(): void {
  const token = tokenState.accessToken
  tokenState.accessToken = null
  tokenState.expiresAt = 0
  if (token && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(token)
    } catch {
      // Best-effort revoke
    }
  }
}

async function waitForGis(timeoutMs = 10_000): Promise<void> {
  if (window.google?.accounts?.oauth2) return
  const start = Date.now()
  await new Promise<void>((resolve, reject) => {
    const timer = window.setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        window.clearInterval(timer)
        resolve()
      } else if (Date.now() - start > timeoutMs) {
        window.clearInterval(timer)
        reject(new Error('Google Identity Services 스크립트를 불러오지 못했습니다. 네트워크를 확인해 주세요.'))
      }
    }, 100)
  })
}

function ensureTokenClient(clientId: string): GoogleTokenClient {
  if (tokenClient && cachedClientId === clientId) {
    return tokenClient
  }

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google Identity Services가 아직 초기화되지 않았습니다.')
  }

  cachedClientId = clientId
  tokenClient = oauth2.initTokenClient({
    client_id: clientId,
    scope: GOOGLE_SCOPES,
    callback: (response: GoogleTokenResponse) => {
      const resolve = pendingResolve
      const reject = pendingReject
      pendingResolve = null
      pendingReject = null

      if (response.error || !response.access_token) {
        reject?.(
          new Error(response.error_description || response.error || 'Google 로그인에 실패했습니다.'),
        )
        return
      }

      tokenState.accessToken = response.access_token
      tokenState.expiresAt = Date.now() + (response.expires_in || 3600) * 1000
      resolve?.(response.access_token)
    },
    error_callback: (err) => {
      const reject = pendingReject
      pendingResolve = null
      pendingReject = null
      if (err.type === 'popup_closed') {
        reject?.(new Error('로그인 팝업이 닫혔습니다.'))
      } else if (err.type === 'popup_failed_to_open') {
        reject?.(new Error('브라우저에서 로그인 팝업이 차단되었습니다. 팝업 차단을 해제해 주세요.'))
      } else {
        reject?.(new Error(err.message || 'Google 인증 중 오류가 발생했습니다.'))
      }
    },
  })

  return tokenClient
}

export async function requestGoogleAccessToken(
  clientId: string,
  options: { prompt?: '' | 'consent' | 'select_account' } = {},
): Promise<string> {
  if (!clientId) {
    throw new Error('Google OAuth Client ID가 설정되지 않았습니다.')
  }
  await waitForGis()
  const client = ensureTokenClient(clientId)

  return new Promise<string>((resolve, reject) => {
    pendingResolve = resolve
    pendingReject = reject
    client.requestAccessToken(options.prompt !== undefined ? { prompt: options.prompt } : {})
  })
}
