# LocalHub Frontend

FastAPI backend와 분리된 정적 frontend입니다.

## 실행

```powershell
cd C:\Users\SSAFY\Desktop\team_proj\frontend
python -m http.server 5173 --bind localhost
```

- 장소 목록: http://localhost:5173/
- 장소 지도: http://localhost:5173/map/
- Backend API 기본 주소: http://localhost:8000

Backend 주소를 바꾸려면 `config.js`의 `window.LOCALHUB_API_BASE_URL`만 수정합니다. 실제 React/Vue 프로젝트로 옮길 때는 이 값을 `VITE_API_BASE_URL` 같은 환경변수로 대체할 수 있습니다.

지도는 Leaflet CDN과 OpenStreetMap 타일을 사용하므로 인터넷 연결이 필요합니다. 관광 데이터 출처는 한국관광공사 TourAPI 4.0이며 공공누리 제3유형을 따릅니다.
