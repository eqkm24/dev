# Cloudflare

Cloudflare Pages 하나로 화면과 공지 API를 같이 배포해요. 별도 Worker는 필요 없어요.

| 파일 | 역할 |
|---|---|
| `web/` | 화면 |
| `functions/api/notices.js` | `GET /api/notices` (Pages Function — Pages가 자동으로 함께 배포) |
| `cloudflare/notices-parser.mjs` | 공지 HTML 파서 (기존 `server/notices.js`에서 옮김) |

## Pages 연결

1. Cloudflare 대시보드 → Workers & Pages → 만들기 → Pages → Git에 연결
2. 이 GitHub 저장소 선택
3. 빌드 설정
   - 프레임워크 프리셋: None
   - 빌드 명령: (비워두기)
   - 빌드 출력 디렉터리: `web`
   - 루트 디렉터리: (비워두기) — 그래야 저장소 맨 위 `functions/`가 함께 배포돼요
4. 저장 및 배포 → `https://<프로젝트>.pages.dev`

환경 변수나 비밀 값은 필요 없어요.

## 확인

`https://<프로젝트>.pages.dev/api/notices` 를 열었을 때

- `"source":"live"` → 학교 사이트에서 실시간으로 가져옴
- `"source":"fallback"` → 학교 사이트 접속 실패, 기본 공지 표시 (대시보드 → 프로젝트 → Functions 로그에서 `[공지 파싱 경고]` 확인)

## 캐시

- 같은 인스턴스 안에서는 메모리에 5분 캐시
- 커스텀 도메인을 연결하면 Cloudflare Cache API로도 5분 캐시 (`*.pages.dev`에서는 Cache API가 저장하지 않을 수 있어요)
