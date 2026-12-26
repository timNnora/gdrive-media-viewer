import type { DriveFolder, GoogleConfig } from '../types/drive'

let pickerLoaded = false

async function waitForGapi(timeoutMs = 10_000): Promise<void> {
  if (window.gapi) return
  const start = Date.now()
  await new Promise<void>((resolve, reject) => {
    const timer = window.setInterval(() => {
      if (window.gapi) {
        window.clearInterval(timer)
        resolve()
      } else if (Date.now() - start > timeoutMs) {
        window.clearInterval(timer)
        reject(new Error('Google Picker API(gapi)를 불러오지 못했습니다.'))
      }
    }, 100)
  })
}

async function ensurePickerLoaded(): Promise<void> {
  if (pickerLoaded && window.google?.picker) return
  await waitForGapi()
  await new Promise<void>((resolve, reject) => {
    window.gapi!.load('picker', {
      callback: () => {
        pickerLoaded = true
        resolve()
      },
      onerror: () => reject(new Error('Google Picker 모듈 로드에 실패했습니다.')),
      timeout: 10_000,
      ontimeout: () => reject(new Error('Google Picker 로드가 시간 초과되었습니다.')),
    })
  })
}

/**
 * Opens Google Picker configured with 3 distinct folder tabs:
 * 1. My Drive (setParent('root'), NO setEnableDrives)
 * 2. Shared with me (setOwnedByMe(false), NO setEnableDrives)
 * 3. Shared drives (setEnableDrives(true) only)
 */
export async function openFolderPicker(
  accessToken: string,
  config: GoogleConfig,
): Promise<DriveFolder | null> {
  await ensurePickerLoaded()
  const pickerApi = window.google?.picker
  if (!pickerApi) {
    throw new Error('Google Picker를 초기화할 수 없습니다.')
  }

  return new Promise<DriveFolder | null>((resolve) => {
    // Tab 1: My Drive (pin to 'root' for reliable folder listing across desktop & mobile browsers)
    const myDriveView = new pickerApi.DocsView(pickerApi.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true)
      .setMimeTypes('application/vnd.google-apps.folder')
      .setMode(pickerApi.DocsViewMode.LIST)
    myDriveView.setParent?.('root')
    myDriveView.setLabel?.('내 드라이브')

    // Tab 2: Shared with me (must NOT call setEnableDrives(true))
    const sharedWithMeView = new pickerApi.DocsView(pickerApi.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true)
      .setMimeTypes('application/vnd.google-apps.folder')
      .setMode(pickerApi.DocsViewMode.LIST)
    sharedWithMeView.setOwnedByMe?.(false)
    sharedWithMeView.setLabel?.('공유 문서함')

    // Tab 3: Shared Drives (setEnableDrives(true) shows Shared Drives exclusively)
    const sharedDrivesView = new pickerApi.DocsView(pickerApi.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true)
      .setMimeTypes('application/vnd.google-apps.folder')
      .setEnableDrives(true)
      .setMode(pickerApi.DocsViewMode.LIST)
    sharedDrivesView.setLabel?.('공유 드라이브')

    const builder = new pickerApi.PickerBuilder()
      .setTitle('감상할 Google Drive 폴더 선택')
      .setLocale('ko')
      .enableFeature(pickerApi.Feature.SUPPORT_DRIVES)
      .addView(myDriveView)
      .addView(sharedWithMeView)
      .addView(sharedDrivesView)
      .setOAuthToken(accessToken)
      .setDeveloperKey(config.apiKey)
      .setCallback((data) => {
        if (data.action === pickerApi.Action.PICKED && data.docs && data.docs.length > 0) {
          const picked = data.docs[0]
          resolve({
            id: picked.id,
            name: picked.name || '선택한 폴더',
          })
        } else if (data.action === pickerApi.Action.CANCEL) {
          resolve(null)
        }
      })

    if (config.appId) {
      builder.setAppId(config.appId)
    }

    const picker = builder.build()
    picker.setVisible(true)
  })
}
