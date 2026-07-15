# LocalHub Frontend

FastAPI backend와 분리된 정적 frontend입니다.

Backend 서버가 먼저 `http://localhost:8000`에서 실행 중이어야 합니다. frontend는 새 터미널을 열어 별도로 실행합니다.

## Frontend 실행

### Git Bash

```bash
cd /c/Users/SSAFY/Desktop/team_proj/frontend
python -m http.server 5173 --bind localhost
```

### Windows PowerShell

```powershell
cd C:\Users\SSAFY\Desktop\team_proj\frontend
python -m http.server 5173 --bind localhost
```

서버를 종료하려면 실행 중인 터미널에서 `Ctrl+C`를 누릅니다.

- 장소 목록: http://localhost:5173/
- 장소 지도: http://localhost:5173/map/
- Backend API 기본 주소: http://localhost:8000

Backend 주소를 바꾸려면 `config.js`의 `window.LOCALHUB_API_BASE_URL`만 수정합니다. 실제 React/Vue 프로젝트로 옮길 때는 이 값을 `VITE_API_BASE_URL` 같은 환경변수로 대체할 수 있습니다.

## 두 서버 실행 순서

터미널 1:

```bash
cd /c/Users/SSAFY/Desktop/team_proj/backend
./.venv/Scripts/python.exe -m uvicorn app.main:app --reload
```

터미널 2:

```bash
cd /c/Users/SSAFY/Desktop/team_proj/frontend
python -m http.server 5173 --bind localhost
```

브라우저에서 `http://localhost:5173/`에 접속합니다.

지도는 Leaflet CDN과 OpenStreetMap 타일을 사용하므로 인터넷 연결이 필요합니다. 관광 데이터 출처는 한국관광공사 TourAPI 4.0이며 공공누리 제3유형을 따릅니다.
