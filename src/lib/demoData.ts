import type { DriveFolder, DriveMediaItem } from '../types/drive'

export const DEMO_ROOT_FOLDER_ID = 'demo-root'

interface DemoFolderBundle {
  folder: DriveFolder
  subfolders: DriveFolder[]
  items: DriveMediaItem[]
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`
}

function makeSceneSvg(opts: {
  width: number
  height: number
  skyTop: string
  skyBottom: string
  sunColor: string
  hill1: string
  hill2: string
  label: string
  sublabel: string
  accent?: string
}): string {
  const { width, height, skyTop, skyBottom, sunColor, hill1, hill2, label, sublabel, accent = '#ffffff' } = opts
  const cx = Math.round(width * 0.68)
  const cy = Math.round(height * 0.34)
  const r = Math.round(Math.min(width, height) * 0.13)
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          <stop offset="100%" stop-color="${skyBottom}"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#g)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${sunColor}" opacity="0.9"/>
      <path d="M0 ${Math.round(height * 0.72)} Q ${Math.round(width * 0.25)} ${Math.round(height * 0.52)} ${Math.round(width * 0.55)} ${Math.round(height * 0.68)} T ${width} ${Math.round(height * 0.62)} L ${width} ${height} L 0 ${height} Z" fill="${hill1}"/>
      <path d="M0 ${Math.round(height * 0.82)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.66)} ${Math.round(width * 0.72)} ${Math.round(height * 0.8)} T ${width} ${Math.round(height * 0.76)} L ${width} ${height} L 0 ${height} Z" fill="${hill2}"/>
      <rect x="${Math.round(width * 0.05)}" y="${Math.round(height * 0.06)}" rx="10" width="${Math.min(260, Math.round(width * 0.6))}" height="52" fill="rgba(12,15,20,0.42)"/>
      <text x="${Math.round(width * 0.05) + 16}" y="${Math.round(height * 0.06) + 25}" fill="${accent}" font-family="Inter, sans-serif" font-size="16" font-weight="600">${label}</text>
      <text x="${Math.round(width * 0.05) + 16}" y="${Math.round(height * 0.06) + 43}" fill="rgba(255,255,255,0.75)" font-family="Inter, sans-serif" font-size="12">${sublabel}</text>
    </svg>
  `)
}

function makeTransparentPngDemoSvg(): string {
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900">
      <circle cx="450" cy="450" r="300" fill="none" stroke="#38bdf8" stroke-width="26" stroke-dasharray="18 14"/>
      <polygon points="450,190 670,580 230,580" fill="#0ea5e9" fill-opacity="0.82" stroke="#f8fafc" stroke-width="14" stroke-linejoin="round"/>
      <circle cx="450" cy="435" r="78" fill="#fbbf24"/>
      <text x="450" y="700" text-anchor="middle" fill="#e2e8f0" font-family="Inter, sans-serif" font-size="34" font-weight="700">ALPHA TRANSPARENT PNG</text>
    </svg>
  `)
}

function makeVideoPosterSvg(title: string, subtitle: string, bg1: string, bg2: string): string {
  return svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
      <defs>
        <linearGradient id="vg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#vg)"/>
      <rect x="64" y="64" width="1152" height="592" rx="24" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="3"/>
      <text x="110" y="545" fill="#ffffff" font-family="Inter, sans-serif" font-size="44" font-weight="700">${title}</text>
      <text x="110" y="596" fill="rgba(255,255,255,0.75)" font-family="Inter, sans-serif" font-size="24">${subtitle}</text>
    </svg>
  `)
}

const DEMO_BUNDLES: Record<string, DemoFolderBundle> = {
  [DEMO_ROOT_FOLDER_ID]: {
    folder: { id: DEMO_ROOT_FOLDER_ID, name: '2026 제주 & 교토 여행 아카이브 (데모)' },
    subfolders: [
      { id: 'demo-sub-kyoto', name: '교토 야경 스냅', parents: [DEMO_ROOT_FOLDER_ID] },
      { id: 'demo-sub-clips', name: '드론 원본 클립 (동영상 전용)', parents: [DEMO_ROOT_FOLDER_ID] },
    ],
    items: [
      {
        id: 'demo-img-1',
        name: 'IMG_2.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 4_820_100,
        modifiedTime: '2026-10-12T09:15:00.000Z',
        imageMediaMetadata: { width: 1600, height: 1000, time: '2026:10:12 17:42:10' },
        demoUrl: makeSceneSvg({
          width: 1600,
          height: 1000,
          skyTop: '#162436',
          skyBottom: '#d97757',
          sunColor: '#fde68a',
          hill1: '#233245',
          hill2: '#131b26',
          label: '성산 일출봉 황혼 (16:10)',
          sublabel: 'IMG_2.jpg · 4.6 MB',
        }),
      },
      {
        id: 'demo-img-2',
        name: 'IMG_10.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 6_140_000,
        modifiedTime: '2026-10-12T11:30:00.000Z',
        imageMediaMetadata: { width: 900, height: 1350, time: '2026:10:12 18:10:04' },
        demoUrl: makeSceneSvg({
          width: 900,
          height: 1350,
          skyTop: '#0f292f',
          skyBottom: '#3c6e71',
          sunColor: '#e2e8f0',
          hill1: '#1b3a42',
          hill2: '#0f2026',
          label: '비자림 세로 프레임 (2:3)',
          sublabel: '자연 정렬 확인: IMG_2 다음 IMG_10',
        }),
      },
      {
        id: 'demo-img-3',
        name: 'Logo_Badge_Transparent.png',
        mimeType: 'image/png',
        kind: 'photo',
        size: 680_200,
        modifiedTime: '2026-10-13T04:12:00.000Z',
        imageMediaMetadata: { width: 900, height: 900, time: '2026:10:13 13:12:00' },
        demoUrl: makeTransparentPngDemoSvg(),
      },
      {
        id: 'demo-img-4',
        name: 'Panorama_Coast_21x9.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 9_410_000,
        modifiedTime: '2026-10-13T08:45:00.000Z',
        imageMediaMetadata: { width: 2100, height: 900, time: '2026:10:13 17:45:22' },
        demoUrl: makeSceneSvg({
          width: 2100,
          height: 900,
          skyTop: '#1e3a5f',
          skyBottom: '#7dd3fc',
          sunColor: '#fef9c3',
          hill1: '#1e4e68',
          hill2: '#102a3c',
          label: '협재 해변 파노라마 (21:9 울트라와이드)',
          sublabel: 'object-fit: contain 크롭 없음 확인',
        }),
      },
      {
        id: 'demo-img-5',
        name: 'Portrait_iPhone_Capture.heic',
        mimeType: 'image/heic',
        kind: 'photo',
        size: 3_150_000,
        modifiedTime: '2026-10-14T02:20:00.000Z',
        imageMediaMetadata: { width: 1000, height: 1400, time: '2026:10:14 11:20:00' },
        demoUrl: makeSceneSvg({
          width: 1000,
          height: 1400,
          skyTop: '#292524',
          skyBottom: '#b45309',
          sunColor: '#fef3c7',
          hill1: '#44403c',
          hill2: '#1c1917',
          label: 'HEIC 고해상도 미리보기',
          sublabel: '브라우저 미지원 포맷 안전 폴백',
        }),
      },
      {
        id: 'demo-img-6',
        name: 'Wave_Motion_Loop.gif',
        mimeType: 'image/gif',
        kind: 'photo',
        size: 2_450_000,
        modifiedTime: '2026-10-14T06:00:00.000Z',
        imageMediaMetadata: { width: 1200, height: 800, time: '2026:10:14 15:00:00' },
        demoUrl: makeSceneSvg({
          width: 1200,
          height: 800,
          skyTop: '#0c4a6e',
          skyBottom: '#38bdf8',
          sunColor: '#f8fafc',
          hill1: '#0369a1',
          hill2: '#082f49',
          label: 'GIF 애니메이션 (2.4 MB)',
          sublabel: '20MB 이하 상세 뷰 자동 원본 재생 대상',
        }),
      },
      {
        id: 'demo-img-7',
        name: 'Square_Studio_Shot.webp',
        mimeType: 'image/webp',
        kind: 'photo',
        size: 1_540_000,
        modifiedTime: '2026-10-15T01:10:00.000Z',
        imageMediaMetadata: { width: 1200, height: 1200, time: '2026:10:15 10:10:00' },
        demoUrl: makeSceneSvg({
          width: 1200,
          height: 1200,
          skyTop: '#1f2937',
          skyBottom: '#64748b',
          sunColor: '#f8fafc',
          hill1: '#334155',
          hill2: '#0f172a',
          label: '정방형 스튜디오 (1:1)',
          sublabel: 'Square_Studio_Shot.webp',
        }),
      },
      {
        id: 'demo-img-8',
        name: 'Hallasan_Dawn_RAW.dng',
        mimeType: 'image/x-adobe-dng',
        kind: 'photo',
        size: 28_900_000,
        modifiedTime: '2026-10-15T21:05:00.000Z',
        imageMediaMetadata: { width: 1800, height: 1200, time: '2026:10:16 06:05:00' },
        demoUrl: makeSceneSvg({
          width: 1800,
          height: 1200,
          skyTop: '#0f172a',
          skyBottom: '#475569',
          sunColor: '#fed7aa',
          hill1: '#1e293b',
          hill2: '#020617',
          label: '한라산 여명 DNG (RAW)',
          sublabel: '27.6 MB · 고해상도 썸네일 미리보기',
        }),
      },
      {
        id: 'demo-img-9',
        name: 'Cafe_Window_Light.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 3_720_000,
        modifiedTime: '2026-10-16T05:30:00.000Z',
        imageMediaMetadata: { width: 1500, height: 1000, time: '2026:10:16 14:30:00' },
        demoUrl: makeSceneSvg({
          width: 1500,
          height: 1000,
          skyTop: '#3f3f46',
          skyBottom: '#a16207',
          sunColor: '#fef08a',
          hill1: '#52525b',
          hill2: '#27272a',
          label: '애월 카페 오후 햇살',
          sublabel: 'Cafe_Window_Light.jpg',
        }),
      },
      {
        id: 'demo-img-10',
        name: 'Ocean_Cliff_Vertical.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 5_210_000,
        modifiedTime: '2026-10-16T07:50:00.000Z',
        imageMediaMetadata: { width: 1000, height: 1500, time: '2026:10:16 16:50:00' },
        demoUrl: makeSceneSvg({
          width: 1000,
          height: 1500,
          skyTop: '#164e63',
          skyBottom: '#0e7490',
          sunColor: '#ecfeff',
          hill1: '#155e75',
          hill2: '#083344',
          label: '주상절리 세로 구도',
          sublabel: 'Ocean_Cliff_Vertical.jpg',
        }),
      },
      {
        id: 'demo-vid-1',
        name: 'Jeju_Coast_Drone_4K.mp4',
        mimeType: 'video/mp4',
        kind: 'video',
        size: 142_500_000,
        modifiedTime: '2026-10-13T09:10:00.000Z',
        webViewLink: 'https://drive.google.com',
        videoMediaMetadata: { width: 3840, height: 2160, durationMillis: '154000' },
        demoUrl: makeVideoPosterSvg('제주 해안 드론 4K', '3840×2160 · 02:34 · MP4', '#0f2942', '#1d4d6b'),
      },
      {
        id: 'demo-vid-2',
        name: 'Sunset_Timelapse_60fps.mov',
        mimeType: 'video/quicktime',
        kind: 'video',
        size: 86_200_000,
        modifiedTime: '2026-10-14T10:25:00.000Z',
        webViewLink: 'https://drive.google.com',
        videoMediaMetadata: { width: 1920, height: 1080, durationMillis: '47000' },
        demoUrl: makeVideoPosterSvg('노을 타임랩스 60fps', '1920×1080 · 00:47 · MOV', '#3b1d1e', '#9a3412'),
      },
      {
        id: 'demo-vid-3',
        name: 'Full_Drive_Route_Tour.mp4',
        mimeType: 'video/mp4',
        kind: 'video',
        size: 512_000_000,
        modifiedTime: '2026-10-15T12:00:00.000Z',
        webViewLink: 'https://drive.google.com',
        videoMediaMetadata: { width: 1920, height: 1080, durationMillis: '3812000' },
        demoUrl: makeVideoPosterSvg('해안도로 드라이브 풀영상', '1920×1080 · 1:03:32 · MP4', '#18242e', '#2c4a52'),
      },
    ],
  },
  'demo-sub-kyoto': {
    folder: { id: 'demo-sub-kyoto', name: '교토 야경 스냅', parents: [DEMO_ROOT_FOLDER_ID] },
    subfolders: [],
    items: [
      {
        id: 'demo-kyoto-1',
        name: 'Gion_Lantern_01.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 4_120_000,
        modifiedTime: '2026-11-02T12:10:00.000Z',
        imageMediaMetadata: { width: 1600, height: 1066, time: '2026:11:02 21:10:00' },
        demoUrl: makeSceneSvg({
          width: 1600,
          height: 1066,
          skyTop: '#111827',
          skyBottom: '#7c2d12',
          sunColor: '#fdba74',
          hill1: '#1f2937',
          hill2: '#090d16',
          label: '기온 거리 야경',
          sublabel: 'Gion_Lantern_01.jpg',
        }),
      },
      {
        id: 'demo-kyoto-2',
        name: 'Fushimi_Torii_02.jpg',
        mimeType: 'image/jpeg',
        kind: 'photo',
        size: 5_080_000,
        modifiedTime: '2026-11-02T13:00:00.000Z',
        imageMediaMetadata: { width: 1000, height: 1400, time: '2026:11:02 22:00:00' },
        demoUrl: makeSceneSvg({
          width: 1000,
          height: 1400,
          skyTop: '#1c1917',
          skyBottom: '#991b1b',
          sunColor: '#fca5a5',
          hill1: '#292524',
          hill2: '#0c0a09',
          label: '후시미 이나리',
          sublabel: 'Fushimi_Torii_02.jpg',
        }),
      },
    ],
  },
  'demo-sub-clips': {
    folder: {
      id: 'demo-sub-clips',
      name: '드론 원본 클립 (동영상 전용)',
      parents: [DEMO_ROOT_FOLDER_ID],
    },
    subfolders: [],
    items: [
      {
        id: 'demo-clip-1',
        name: 'Drone_Takeoff_Raw.mov',
        mimeType: 'video/quicktime',
        kind: 'video',
        size: 265_000_000,
        modifiedTime: '2026-10-14T08:00:00.000Z',
        webViewLink: 'https://drive.google.com',
        videoMediaMetadata: { width: 3840, height: 2160, durationMillis: '92000' },
        demoUrl: makeVideoPosterSvg('드론 이륙 원본', '4K · 01:32 · 자동 동영상 탭 활성화 확인', '#112233', '#1e3a5f'),
      },
      {
        id: 'demo-clip-2',
        name: 'Cliff_Orbit_4K.mp4',
        mimeType: 'video/mp4',
        kind: 'video',
        size: 194_000_000,
        modifiedTime: '2026-10-14T08:30:00.000Z',
        webViewLink: 'https://drive.google.com',
        videoMediaMetadata: { width: 3840, height: 2160, durationMillis: '68000' },
        demoUrl: makeVideoPosterSvg('절벽 오빗 샷', '4K · 01:08 · MP4', '#162c2b', '#115e59'),
      },
    ],
  },
}

export function getDemoFolderBundle(folderId: string): DemoFolderBundle {
  return DEMO_BUNDLES[folderId] || DEMO_BUNDLES[DEMO_ROOT_FOLDER_ID]
}
