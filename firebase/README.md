# Firebase

기기 간 동기화 데이터를 Firestore에 저장해요. (기존 Node 서버의 `data/*.json`을 대신함)

| 파일 | 역할 |
|---|---|
| `firestore.rules` | 보안 규칙 — 누가 무엇을 읽고 쓸 수 있는지 |
| `firebase.json`, `firestore.indexes.json` | Firebase CLI 설정 |
| `.firebaserc` | 연결할 프로젝트 ID (`YOUR_FIREBASE_PROJECT_ID`를 바꾸기) |
| `web/js/firebase-config.js` | 화면이 쓰는 웹 앱 설정 값 (`YOUR_...` 바꾸기) |
| `web/js/sync.js` | `apiLoad` / `apiSave`가 Firestore를 읽고 씀 |

## 처음 설정

1. https://console.firebase.google.com 에서 프로젝트 만들기
2. **Firestore Database → 데이터베이스 만들기**
   - 위치: `asia-northeast3 (서울)` 추천 — 나중에 못 바꿔요
   - 모드: 프로덕션 모드
3. **프로젝트 설정 → 내 앱 → 웹 앱 추가(`</>`)**
   - Firebase 호스팅은 체크하지 않기 (호스팅은 Cloudflare)
   - 나오는 `firebaseConfig` 값을 `web/js/firebase-config.js`에 붙여넣기
4. **보안 규칙 배포** (둘 중 하나)
   - 콘솔: Firestore → 규칙 탭에 `firestore.rules` 내용을 붙여넣고 게시
   - CLI: `.firebaserc`에 프로젝트 ID를 넣고
     ```bash
     npx firebase-tools login
     npm run deploy:rules
     ```
5. `web/js/firebase-config.js`를 커밋하고 push → Cloudflare Pages가 다시 배포하면 동기화가 켜져요

## 데이터 구조

```
sync/{동기화 ID}
  rev:       1, 2, 3 …  (저장할 때마다 +1)
  updatedAt: 서버 시각
  data:      { classes: [], tasks: [], academic: [], clubs: [], notes: [], notices: [] }
```

## 보안 규칙이 하는 일

기존 서버와 같은 방식이에요: **동기화 ID를 아는 사람만 그 데이터를 읽고 쓸 수 있어요.**

- ID 목록 조회 금지 → 남의 ID를 훑어볼 수 없음
- 삭제 금지
- `rev`는 1부터 1씩만 증가 → 두 기기가 동시에 저장해도 덮어쓰기 꼬임 방지
- 정해진 6개 목록만, 목록당 최대 2000개

더 안전하게 하려면 나중에 Firebase Auth(익명 로그인 등)로 사용자별로 묶거나, App Check로 내 사이트에서 온 요청만 받도록 할 수 있어요.

## 알아둘 점

- Firestore 문서 하나는 최대 **1 MiB**예요 (예전 서버는 2 MB). 강의노트를 아주 많이 쓰면 저장이 실패할 수 있어요.
- 앱은 30초마다 다른 기기의 변경을 확인해요(문서 1개 읽기). 무료 한도(하루 읽기 5만 건) 안에서 소규모로 쓰기엔 충분해요.
- `firebase-config.js`의 값은 공개돼도 되는 값이에요. 서비스 계정 키(`*-adminsdk-*.json`)는 절대 커밋하지 마세요 (`.gitignore`에 막아 둠).
