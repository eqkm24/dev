# 컨트롤A (Campus Life Assistant)

시간표 · 과제 · 학사일정 · 공지를 한곳에서 관리하는 학교생활 어시스턴트.

## 구조

```
GitHub (이 저장소)
  │  main에 push하면 자동 배포
  ▼
Cloudflare Pages ──────────────────────────────┐
  ├─ web/                화면 (HTML/CSS/JS)      │
  └─ functions/api/      GET /api/notices        │ 학교 공지 크롤링
                                                  │
브라우저 ── Firebase JS SDK ──▶ Firebase Firestore (sync/{동기화 ID})
```

| 폴더 | 어디로 | 하는 일 |
|---|---|---|
| `web/` | Cloudflare Pages | 화면 전체. `web/vendor/firebase/`에 Firebase SDK 13.4.0 포함 |
| `functions/` | Cloudflare Pages (자동) | `GET /api/notices` — 연암공대 공지 크롤링 + 5분 캐시 |
| `cloudflare/` | (functions가 가져다 씀) | 공지 HTML 파서 |
| `firebase/` | Firebase | Firestore 보안 규칙·프로젝트 설정 |
| `test/` | — | `npm test` |

## 처음 설정

1. **Firebase** → `firebase/README.md` (Firestore 만들기, 규칙 배포, `web/js/firebase-config.js` 채우기)
2. **Cloudflare** → `cloudflare/README.md` (Pages를 이 저장소에 연결)

Firebase 설정 전에도 앱은 동작해요. 동기화만 꺼지고 데이터는 그 기기에 저장돼요.

## 로컬 실행

```bash
npm run dev     # Cloudflare 로컬 서버 (http://localhost:8788) — 화면 + /api/notices
npm test        # 공지 파서 테스트
```

## 이전 버전(Node 서버)에서 바뀐 점

- `server.js`, `server/` 삭제. 화면은 Pages, 공지는 Pages Function, 동기화는 Firestore가 맡아요.
- 동기화 API(`/api/sync/*`)는 없어지고 `web/js/sync.js`가 Firestore를 직접 읽고 써요. 동기화 동작 방식은 같아요.
- 예전 서버의 `data/` 폴더에 있던 동기화 데이터는 자동으로 옮겨지지 않아요. 앱의 "백업 내보내기 → 가져오기"로 옮기세요.
