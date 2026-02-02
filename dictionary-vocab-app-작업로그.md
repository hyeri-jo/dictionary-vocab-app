# Dictionary Vocab App - 작업 로그

## 작성일: 2026-02-02
## 프로젝트 경로: /Users/johyeri/dictionary-vocab-app

---

## 1. 프로젝트 전체 구조

```
/Users/johyeri/dictionary-vocab-app/
├── extension/                        # Chrome 확장 프로그램
│   ├── manifest.json                 # 확장 설정 (Manifest V3)
│   ├── content.js                    # 모든 페이지에서 실행 - Google Dictionary 단어 캡처
│   ├── background.js                 # 서비스 워커 - chrome.storage에 단어 저장
│   ├── popup.html                    # 확장 팝업 UI
│   ├── popup.js                      # 팝업 로직
│   └── icons/                        # 확장 아이콘 (16, 48, 128px)
│
└── web-app/                          # React 웹앱 (Vite + TailwindCSS)
    ├── index.html                    # 진입 HTML (PWA 메타 태그 포함)
    ├── package.json                  # 의존성 (react, firebase, tailwindcss)
    ├── vite.config.js                # Vite 설정 (react + tailwindcss 플러그인)
    ├── public/
    │   ├── manifest.json             # PWA 매니페스트
    │   ├── sw.js                     # 서비스 워커 (오프라인 캐싱)
    │   ├── icon-192.png              # PWA 아이콘 (192x192)
    │   └── icon-512.png              # PWA 아이콘 (512x512)
    └── src/
        ├── main.jsx                  # React 진입점 + 서비스 워커 등록
        ├── App.jsx                   # 메인 컴포넌트 (모든 기능 통합)
        ├── index.css                 # TailwindCSS import
        ├── firebase.js               # Firebase 초기화 (auth, db, googleProvider)
        ├── hooks/
        │   ├── useExtensionSync.js   # 익스텐션 ↔ localStorage 동기화
        │   ├── useAuth.js            # Google 로그인/로그아웃
        │   └── useFirebaseSync.js    # Firestore ↔ localStorage 동기화
        ├── utils/
        │   ├── dictionaryAPI.js      # Free Dictionary API 클라이언트
        │   └── parseHistory.js       # Google Dictionary 형식 파서
        └── components/
            ├── WordSearch.jsx        # 단어 검색 + 추가 UI
            ├── SearchBar.jsx         # 필터/정렬 검색바
            ├── WordList.jsx          # 단어 목록 컨테이너
            ├── WordCard.jsx          # 개별 단어 카드
            ├── ReviewMode.jsx        # 플래시카드 복습 모드
            └── ImportModal.jsx       # JSON 가져오기 모달
```

---

## 2. 오늘 작업 내용 (2026-02-02)

### Phase 1: PWA 설정

**목적:** 모바일에서 앱처럼 설치 가능하게 만들기

#### 생성한 파일:

**`web-app/public/manifest.json`**
- 앱 이름: "My Vocabulary", 줄임: "Vocabulary"
- 테마 색상: #3b82f6 (파란색)
- display: standalone (브라우저 UI 없이 앱처럼 표시)
- 아이콘: icon-192.png, icon-512.png

**`web-app/public/sw.js`**
- 서비스 워커 (오프라인 지원)
- 정적 파일: 캐시 우선 전략 (cache-first)
- API 호출 (dictionaryapi, firestore): 네트워크 우선 전략 (network-first)
- chrome-extension:// 요청은 무시
- 캐시 이름: "vocab-v1" (버전 업 시 이 이름 변경)

**`web-app/public/icon-192.png`, `icon-512.png`**
- Python으로 생성한 간단한 파란 배경 + 흰색 "V" 아이콘
- 나중에 디자인 변경하려면 이 파일 교체하면 됨

#### 수정한 파일:

**`web-app/index.html`** — 추가된 메타 태그:
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<meta name="theme-color" content="#3b82f6" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Vocabulary" />
<link rel="icon" type="image/png" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/icon-192.png" />
<link rel="manifest" href="/manifest.json" />
<title>My Vocabulary</title>
```

**`web-app/src/main.jsx`** — 서비스 워커 등록 코드 추가:
```javascript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
```

---

### Phase 2: Firebase 클라우드 동기화

**목적:** PC ↔ 모바일 간 단어장 동기화

#### npm 패키지 설치:
```bash
npm install firebase
```

#### 생성한 파일:

**`web-app/src/firebase.js`**
- Firebase 앱 초기화
- export: `auth` (인증), `db` (Firestore), `googleProvider` (Google 로그인)
- Firebase 프로젝트: my-voca-dc44c
- config 값이 하드코딩되어 있음 (프로젝트 변경 시 여기 수정)

**`web-app/src/hooks/useAuth.js`**
- `useAuth()` 커스텀 훅
- `onAuthStateChanged`로 로그인 상태 감지
- `signInWithPopup`으로 Google 팝업 로그인
- `signOut`으로 로그아웃
- 반환값: `{ user, loading, login, logout }`

**`web-app/src/hooks/useFirebaseSync.js`**
- `useFirebaseSync(user)` 커스텀 훅 (user가 null이면 동기화 안 함)
- Firestore 구조: `users/{uid}/words/{wordId}`
- 문서 ID에 `/`가 포함될 수 있어서 `__SLASH__`로 인코딩 (encodeId 함수)

동기화 로직:
1. **Push (로컬 → Firestore):**
   - `vocab-local-updated` 커스텀 이벤트 감지
   - localStorage에서 단어 읽어서 Firestore에 batch write
   - Firestore batch 한도 500개 → 499개씩 나눠서 처리
   - `isSyncingFromFirestore` 플래그로 무한 루프 방지

2. **Pull (Firestore → 로컬):**
   - `onSnapshot`으로 Firestore 실시간 변경 감지
   - `updatedAt` 타임스탬프 비교로 충돌 해결 (더 최신이 이김)
   - 변경 있으면 localStorage에 머지 후 `vocab-storage-changed` 이벤트 dispatch
   - `isSyncingToFirestore` 플래그로 무한 루프 방지

3. **Delete 동기화:**
   - `vocab-local-deleted` 이벤트 감지
   - Firestore에서도 해당 문서 삭제

#### 수정한 파일:

**`web-app/src/hooks/useExtensionSync.js`** — 5가지 변경:

1. `saveToLocalStorage()` 함수 끝에 커스텀 이벤트 추가:
```javascript
window.dispatchEvent(new CustomEvent("vocab-local-updated"));
```

2. `updateWord()`에 `updatedAt` 타임스탬프 추가:
```javascript
// 변경 전:
const next = prev.map((w) => (w.id === id ? { ...w, ...updates } : w));
// 변경 후:
const next = prev.map((w) =>
  w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w
);
```

3. `deleteWord()`에 Firebase 삭제 이벤트 추가:
```javascript
window.dispatchEvent(new CustomEvent("vocab-local-deleted", { detail: { deletedIds: [id] } }));
```

4. `addWord()` 함수 신규 추가 (WordSearch에서 호출):
- id 형식: `en<en<단어` (소문자)
- 이전에 삭제한 단어면 삭제 목록에서 제거
- 이미 존재하면 무시
- 새 단어 객체 생성 후 목록 앞에 추가
- `updatedAt: Date.now()` 포함

5. `vocab-storage-changed` 이벤트 리스너 추가:
- Firestore에서 pull된 데이터가 localStorage에 머지되면 발생
- localStorage에서 다시 읽어 React state 업데이트

6. 반환값에 `addWord` 추가:
```javascript
return { words, isConnected, lastSync, importFromJSON, updateWord, deleteWord, addWord, refreshDetails, clearAllData };
```

---

### Phase 3: 모바일 단어 검색/추가

**목적:** 익스텐션 없이도 단어를 검색해서 단어장에 추가

#### 생성한 파일:

**`web-app/src/components/WordSearch.jsx`**
- props: `onAdd` (단어 추가 함수), `existingWords` (중복 검사용)
- 검색창에 영어 단어 입력 → Search 클릭 → `fetchWordDetails()` 호출
- 결과 표시: 단어, 발음기호, 발음 재생, 품사별 정의 (최대 3개), 예문, 동의어
- "Add to my vocabulary" 버튼 → `onAdd()` 호출
- 이미 존재하는 단어: "Already in vocabulary" 비활성화
- 추가 완료: "Added!" 표시

#### 수정한 파일:

**`web-app/src/App.jsx`** — 3가지 변경:

1. import 추가:
```javascript
import { useAuth } from "./hooks/useAuth";
import { useFirebaseSync } from "./hooks/useFirebaseSync";
import WordSearch from "./components/WordSearch";
```

2. 훅 연결:
```javascript
const { ..., addWord, ... } = useExtensionSync();
const { user, loading: authLoading, login, logout } = useAuth();
useFirebaseSync(user);
```

3. UI 추가:
- 헤더 오른쪽: 로그인/로그아웃 버튼 (로그인 시 프로필 사진 + 이름 표시)
- 단어 리스트 위: `<WordSearch onAdd={addWord} existingWords={words} />`

---

## 3. 동기화 흐름 (전체)

```
[PC Chrome]
  Google Dictionary에서 단어 조회
    → content.js가 캡처
    → background.js가 chrome.storage에 저장
    → content.js가 postMessage로 웹앱에 알림
    → useExtensionSync가 수신 → localStorage에 머지
    → saveToLocalStorage() → "vocab-local-updated" 이벤트
    → useFirebaseSync가 감지 → Firestore에 push

[Firestore]
    → onSnapshot이 변경 감지
    → localStorage에 머지 → "vocab-storage-changed" 이벤트
    → useExtensionSync가 감지 → React state 업데이트

[모바일 PWA]
  WordSearch에서 단어 검색
    → addWord() → localStorage에 저장
    → saveToLocalStorage() → "vocab-local-updated" 이벤트
    → useFirebaseSync가 감지 → Firestore에 push
    → PC의 onSnapshot이 감지 → PC에도 반영
```

---

## 4. 주요 커스텀 이벤트 정리

| 이벤트 이름 | 발생 위치 | 수신 위치 | 용도 |
|---|---|---|---|
| `vocab-local-updated` | useExtensionSync (saveToLocalStorage) | useFirebaseSync | 로컬 변경 → Firestore push |
| `vocab-local-deleted` | useExtensionSync (deleteWord) | useFirebaseSync | 삭제 → Firestore 삭제 |
| `vocab-storage-changed` | useFirebaseSync (onSnapshot) | useExtensionSync | Firestore pull → React state 반영 |

---

## 5. localStorage 키 정리

| 키 | 내용 |
|---|---|
| `dictionary-vocab-words` | 단어 배열 JSON |
| `dictionary-vocab-meta` | `{ lastSync: timestamp }` |
| `dictionary-vocab-deleted` | 삭제된 단어 ID 배열 JSON |

---

## 6. 외부 서비스 정보

### Firebase
- 프로젝트: my-voca-dc44c
- 콘솔: https://console.firebase.google.com (dahn1002@gmail.com 로그인)
- Authentication: Google 로그인 활성화됨
- Firestore: test mode (30일 후 보안 규칙 설정 필요)
- 승인된 도메인: localhost, 127.0.0.1, web-app-vert-nine.vercel.app

### Vercel
- 배포 URL: https://web-app-vert-nine.vercel.app
- 프로젝트: hyeri-jos-projects-df3a62e1/web-app
- 계정: dahn1002@gmail.com
- 자동 배포 아님 (수동 `vercel --prod --yes`)

### GitHub
- 레포: https://github.com/hyeri-jo/dictionary-vocab-app
- 계정: hyeri-jo (dahn1002@gmail.com)

### Free Dictionary API
- URL: https://api.dictionaryapi.dev/api/v2/entries/en/{word}
- 무료, API 키 불필요
- 영어 단어만 지원

---

## 7. 개발/빌드/배포 명령어

```bash
# 개발 서버 실행
cd /Users/johyeri/dictionary-vocab-app/web-app
npm run dev
# → http://localhost:5173

# 프로덕션 빌드
npm run build
# → web-app/dist/ 에 출력

# 로컬에서 빌드 결과 미리보기
npm run preview

# Vercel 배포
vercel --prod --yes

# npm 캐시 문제 시
npm install --cache /tmp/npm-cache
```

---

## 8. 수정 시 참고사항

### 앱 이름/색상 변경
- `web-app/public/manifest.json` — name, short_name, theme_color
- `web-app/index.html` — theme-color 메타 태그

### 앱 아이콘 변경
- `web-app/public/icon-192.png`, `icon-512.png` 교체

### Firebase 프로젝트 변경
- `web-app/src/firebase.js` — firebaseConfig 값 교체

### Firestore 보안 규칙 (test mode 만료 시)
Firebase Console > Firestore > 규칙 탭에서:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```
이 규칙은 로그인한 사용자가 자기 데이터만 읽기/쓰기 가능하게 함.

### 서비스 워커 캐시 갱신
- `web-app/public/sw.js`에서 `CACHE_NAME`을 `vocab-v2` 등으로 변경
- 이전 캐시가 자동 삭제됨

### 단어 데이터 구조 (각 단어 객체)
```javascript
{
  id: "en<en<example",              // 고유 ID (sourceLang<targetLang<word)
  word: "example",                   // 단어
  definition: "a thing...",          // 기본 정의
  sourceLang: "en",                  // 원문 언어
  targetLang: "en",                  // 번역 언어
  isFavorite: false,                 // 즐겨찾기
  tags: ["tech"],                    // 태그 배열
  notes: "",                         // 메모
  reviewCount: 0,                    // 복습 횟수
  lastReviewed: null,                // 마지막 복습 시간
  missCount: 0,                      // 틀린 횟수
  updatedAt: 1706811600000,          // 마지막 수정 시간 (동기화용)
  details: {                         // Free Dictionary API 결과
    word: "example",
    phonetic: "/igzampul/",
    audio: "https://...",
    meanings: [
      {
        partOfSpeech: "noun",
        definitions: [
          {
            definition: "a thing characteristic...",
            example: "set an example",
            synonyms: ["illustration"],
            antonyms: []
          }
        ],
        synonyms: ["instance"],
        antonyms: []
      }
    ]
  }
}
```

---

## 9. 트러블슈팅 기록

### npm install 권한 에러
- 증상: `EACCES` 에러, npm 캐시 폴더 권한 문제
- 해결: `npm install --cache /tmp/npm-cache` (임시 캐시 경로 사용)
- 근본 해결: `sudo chown -R $(whoami) ~/.npm`

### Chrome 프로필별 localhost 접속 불가
- 증상: hyeri@eoeoeo.net 크롬 프로필에서 localhost:5173 무한 로딩
- 원인: 해당 프로필의 DNS/프록시 설정 또는 확장 프로그램 영향
- 해결: `127.0.0.1:5173`으로 접속

### Firebase 로그인 팝업 안 뜸
- 증상: Sign in 버튼 클릭해도 반응 없음
- 에러: `auth/unauthorized-domain`
- 원인: `127.0.0.1`이 Firebase 승인 도메인에 없음
- 해결: Firebase Console > Authentication > Settings > 승인된 도메인에 `127.0.0.1` 추가
- 추가 해결: localhost에서 Cmd+Shift+R (강제 새로고침) 후 접속

### Vercel 배포 후 로그인 안 됨
- 원인: 배포 도메인이 Firebase 승인 도메인에 없음
- 해결: Firebase Console > Authentication > Settings > 승인된 도메인에 배포 URL 추가
