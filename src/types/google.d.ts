export {}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: GoogleTokenResponse) => void
            error_callback?: (error: { type: string; message?: string }) => void
          }) => GoogleTokenClient
          revoke: (token: string, done?: () => void) => void
        }
      }
      picker?: {
        PickerBuilder: new () => GooglePickerBuilder
        DocsView: new (viewId?: string) => GoogleDocsView
        ViewId: {
          FOLDERS: string
          DOCS: string
        }
        DocsViewMode: {
          LIST: string
          GRID: string
        }
        Feature: {
          SUPPORT_DRIVES: string
          NAV_HIDDEN: string
        }
        Action: {
          PICKED: string
          CANCEL: string
        }
        Response: {
          ACTION: string
          DOCUMENTS: string
        }
        Document: {
          ID: string
          NAME: string
          MIME_TYPE: string
        }
      }
    }
    gapi?: {
      load: (
        api: string,
        callback:
          | (() => void)
          | {
              callback: () => void
              onerror?: () => void
              timeout?: number
              ontimeout?: () => void
            },
      ) => void
    }
  }
}

export interface GoogleTokenResponse {
  access_token: string
  expires_in: number
  scope: string
  token_type: string
  error?: string
  error_description?: string
}

export interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: '' | 'consent' | 'select_account' }) => void
}

export interface GoogleDocsView {
  setIncludeFolders: (include: boolean) => GoogleDocsView
  setSelectFolderEnabled: (enabled: boolean) => GoogleDocsView
  setMimeTypes: (mimeTypes: string) => GoogleDocsView
  setMode: (mode: string) => GoogleDocsView
  setEnableDrives: (enable: boolean) => GoogleDocsView
  setParent?: (parentId: string) => GoogleDocsView
  setOwnedByMe?: (owned: boolean) => GoogleDocsView
  setLabel?: (label: string) => GoogleDocsView
}

export interface GooglePickerBuilder {
  addView: (view: GoogleDocsView | string) => GooglePickerBuilder
  enableFeature: (feature: string) => GooglePickerBuilder
  setOAuthToken: (token: string) => GooglePickerBuilder
  setDeveloperKey: (key: string) => GooglePickerBuilder
  setAppId: (appId: string) => GooglePickerBuilder
  setTitle: (title: string) => GooglePickerBuilder
  setLocale: (locale: string) => GooglePickerBuilder
  setCallback: (callback: (data: GooglePickerCallbackData) => void) => GooglePickerBuilder
  build: () => { setVisible: (visible: boolean) => void }
}

export interface GooglePickerCallbackData {
  action: string
  docs?: Array<{
    id: string
    name: string
    mimeType?: string
  }>
}
