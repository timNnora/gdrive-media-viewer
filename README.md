# DriveFrame — Google Drive 사진·동영상 뷰어 SPA

백엔드 없이 브라우저에서 Google Drive API v3, Google Picker API, Google Identity Services(OAuth 2.0)와 직접 통신하는 순수 프론트엔드 미디어 뷰어입니다.

## 주요 기능

- **OAuth Scope 최소화**: `drive.readonly` + `drive.appdata` (Drive 전체 쓰기 권한 불필요)
- **사진 / 동영상 분리 탭**: 단일 API 쿼리로 사진과 동영상을 함께 수집해 즉시 전환, 사진이 없고 동영상만 있는 폴더에서는 동영상 탭 자동 활성화
- **원본 비율 유지 반응형 그리드**: `object-fit: contain` + 한 화면 4(`2×2`) / 6(`3×2`) / 8(`4×2`)장 뷰포트 맞춤, 세로 화면 전치(`2×3`/`2×4`), 최소 셀 높이 `220px` 보장, `@tanstack/react-virtual` 행 단위 가상 스크롤
- **하위 폴더 & 공유 드라이브**: Breadcrumb 경로 탐색 + 상단 하위 폴더 칩 바 분리 + 공유 드라이브/공유 문서함 지원
- **2단계 프로그레시브 사진 로딩 & 엣지케이스**: 그리드(`=s800`/`=s1024`) → 상세 뷰(`=s2400`) → 줌/'원본 보기' 시 `alt=media` Blob (LRU 캐시), 인접 이미지(이전 1 / 다음 2) 프리로딩, 403/만료 시 `thumbnailLink` 자동 재조회, GIF(20MB 이하) 자동 재생, HEIC/RAW/PSD 안전 미리보기, 투명 PNG/WebP/SVG 체커보드 토글
- **동영상 스트리밍 재생**: Google Drive 공식 Preview `<iframe>` + 'Drive 새 탭에서 열기' 폴백 + 외부 내비게이션 크롬
- **즐겨찾기 & 최근 폴더 동기화**: `drive.appdata` JSON + `localStorage` 미러 + 500ms 디바운스 배치 + 멀티탭 Set 병합
- **1시간 토큰 만료 복구**: 401 감지 시 현재 폴더/탭/스크롤/라이트박스 상태를 유지한 채 비침습 재인증 배너 표시

## Google Cloud Console 설정 방법

1. [Google Cloud Console](https://console.cloud.google.com/)에서 프로젝트 생성 후 아래 API 활성화:
   - **Google Drive API**
   - **Google Picker API**
2. **OAuth 동의 화면 (Google Auth Platform > Audience)**:
   - User Type: **External (Testing 모드)** 또는 **Workspace Internal**
   - Testing 모드일 경우 **Test users**에 본인 및 지인 Google 계정 추가 (최대 100명, 별도 CASA 심사 불필요)
   - Scopes에 `.../auth/drive.readonly`, `.../auth/drive.appdata` 추가
3. **사용자 인증 정보 (Clients & API Keys)**:
   - **OAuth 2.0 Client ID (Web application)** 생성 → Authorized JavaScript origins에 `http://localhost:5173` (및 배포 도메인) 추가
   - **API Key** 생성 (HTTP 리퍼러 제한 및 Picker API 제한 권장)
4. 프로젝트 루트에 `.env` 파일 생성 (`.env.example` 참고):
   ```env
   VITE_GOOGLE_CLIENT_ID=123456789012-xxxx.apps.googleusercontent.com
   VITE_GOOGLE_API_KEY=AIzaSy...
   VITE_GOOGLE_APP_ID=123456789012
   ```
   > `.env` 없이 실행한 뒤 웹 UI의 **Google Cloud OAuth / Picker 설정** 패널에서 입력하거나, **데모 폴더로 먼저 체험하기** 버튼으로 바로 기능을 확인할 수 있습니다.

## 실행 방법

```bash
npm install
npm run dev
```

프로덕션 빌드 검증:

```bash
npm run build
```

## GitHub Pages 배포

`main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`이 자동으로 빌드 후 GitHub Pages에 배포합니다.

- **배포 URL**: `https://timnnora.github.io/gdrive-media-viewer/`
- **GCP OAuth 설정 추가**: Google Cloud Console → OAuth 2.0 Client ID → **Authorized JavaScript origins**에 `https://timnnora.github.io`를 추가하세요.
- **선택 사항 (기본 키 주입)**: GitHub 저장소 `Settings → Secrets and variables → Actions → Variables`에 `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`, `VITE_GOOGLE_APP_ID`를 등록하면 빌드 시 자동 주입됩니다. (미등록 상태에서도 앱 화면의 설정 패널 또는 데모 모드로 바로 사용 가능합니다.)

