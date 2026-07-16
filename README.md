# LocalHub Seoul Frontend

서울 장소 탐색, 코스 구성, 지역정보, 커뮤니티를 제공하는 Vue 3 SPA입니다. 백엔드는 별도 `backend` 저장소로 운영합니다.

## 로컬 실행

Node.js 20 이상을 권장합니다.

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

- 웹: `http://localhost:5173`
- 프로덕션 빌드: `npm run build`

## 환경변수

- `VITE_KAKAO_MAP_KEY`: Kakao Developers JavaScript 키
- `VITE_API_BASE_URL`: 백엔드 API 주소. 로컬 기본값은 `http://localhost:8000/api`

실제 키가 들어 있는 `.env`는 Git에서 제외되고 `.env.example`만 커밋합니다.

## 백엔드 연동

모든 서버 요청은 `src/api.js`의 `VITE_API_BASE_URL`을 기준으로 합니다. 지역정보 상세와 코스짜기 지도 팝업은 동일한 `GET /locations/{content_id}/reviews` 응답을 사용합니다.

## 배포

Netlify에서 저장소 루트를 Base directory로 사용합니다.

- Build command: `npm run build`
- Publish directory: `dist`
- 환경변수 `VITE_API_BASE_URL`: 배포된 백엔드의 `/api` URL

`netlify.toml`은 SPA 새로고침을 `index.html`로 연결합니다.

## 구조

```text
src/
  components/  공용 UI 컴포넌트
  views/       라우트 화면
  api.js       백엔드 요청 공통 함수
  main.js      앱 진입점
public/        정적 파일
```
