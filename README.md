# 하루놀이터 (daily-play-hub)

하루 1분, 가볍게 즐기는 **테스트 & 미니게임**을 매일 하나씩 올리는 100% 정적 웹사이트예요.
빌드 도구나 프레임워크 없이 순수 HTML/CSS/JS만으로 동작해서 **Cloudflare Pages**와 **GitHub Pages** 어디에나 설정 없이 그대로 배포됩니다.

- 라이브 주소(Cloudflare Pages 연결 후): `https://daily-play-hub.pages.dev/` (예시 주소 — 실제 프로젝트 이름에 따라 달라질 수 있음)
- GitHub 저장소: <https://github.com/minjooong/daily-play-hub>

## 폴더 구조

```text
daily-play-hub/
├── index.html                     # 허브 메인 (games.json을 읽어 카드 목록 표시)
├── about.html                     # 사이트 소개 · 문의 안내
├── privacy.html                   # 개인정보처리방침 (로컬스토리지 · 향후 애드센스 대비)
├── robots.txt                     # 검색엔진 크롤링 안내 (+ sitemap 주소)
├── sitemap.xml                    # 사이트맵 (도메인 자리표시자 포함)
├── games.json                     # 놀이 목록 데이터 (새 콘텐츠는 여기에 1개 추가)
├── .nojekyll                      # GitHub Pages에서 Jekyll 처리 생략
├── assets/
│   ├── style.css                  # 공통 스타일 (모바일 퍼스트 · 라이트 테마)
│   ├── hub.js                     # 허브 카드 렌더링 · 카테고리 필터
│   ├── share.js                   # 공통 공유 헬퍼 — OS 공유 시트(Web Share API) + 클립보드 복사 폴백
│   ├── favicon.svg                # 파비콘
│   └── og-*.png                   # 공유용 OG 이미지 (1200x630)
├── tests/
│   └── spending-mbti/index.html   # 1호 테스트: 내 소비 성향 테스트 (1분 컷)
└── games/
    └── reaction-speed/index.html  # 1호 미니게임: 순간 반응속도 테스트
```

## 로컬 미리보기

`fetch('games.json')`을 쓰기 때문에 파일을 더블클릭(`file://`)해서 열면 목록이 비어 보여요. 로컬 서버로 열어 주세요.

```bash
cd daily-play-hub
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```

## 새 테스트 / 게임 추가하기 (매일 1개 자동화용)

새 콘텐츠를 올리는 방법은 **① 폴더에 페이지 1개 추가 + ② `games.json`에 항목 1개 추가**뿐이에요. 허브 카드와 카테고리 필터는 자동으로 반영됩니다.

### 1) 페이지 만들기

- 테스트: `tests/<영문-슬러그>/index.html` (예: `tests/love-language/index.html`)
- 미니게임: `games/<영문-슬러그>/index.html` (예: `games/memory-match/index.html`)

기존 페이지(`tests/spending-mbti/index.html` 또는 `games/reaction-speed/index.html`)를 복사해서 제목·문구·스크립트를 바꾸는 게 제일 빠릅니다. 복사할 때 아래를 지켜 주세요.

- 공통 스타일은 상대 경로 `../../assets/style.css`, 파비콘은 `../../assets/favicon.svg`, 허브로 돌아가는 링크는 `../../index.html`을 사용합니다.
- 공유 버튼은 공통 헬퍼 `../../assets/share.js`를 인라인 스크립트보다 먼저 불러오고 `window.DailyPlayShare.share({ title, text, onToast, copySuccessText, copyFailText })`를 호출합니다. 지원 기기에서는 OS 공유 시트(카카오톡·메시지 앱)가 열리고, 미지원(데스크톱 등)이거나 실패하면 클립보드 복사로 폴백해 `onToast`로 알립니다. `text` 안에 링크 줄이 있으면 링크는 `url`로 분리해 넘기고, 사용자가 공유 시트를 취소(`AbortError`)하면 토스트 없이 조용히 끝납니다.
- `<title>`, `<meta name="description">`, `og:title`, `og:description`, `og:image`를 새 콘텐츠에 맞게 바꿉니다.
- 광고 자리를 넣고 싶으면 `<!-- AD_SLOT_TOP -->`, `<!-- AD_SLOT_BOTTOM -->` 주석이 있던 자리를 유지합니다.
- 아래쪽 `info-section`에 "무엇인지 · 어떻게 하는지 · 팁" 같은 짧은 안내 글을 2~3문단 넣으면 검색 노출과 애드센스 심사에 도움이 됩니다.
- 외부 라이브러리·외부 폰트·빌드 단계는 쓰지 않습니다. (파일만 올리면 바로 배포)

### 2) `games.json`에 항목 추가

`items` 배열에 항목을 하나 추가합니다. **날짜가 최신인 항목이 허브 맨 앞에 표시**됩니다.

```json
{
  "id": "memory-match",
  "title": "기억력 카드 매칭",
  "subtitle": "한 줄 소개 (카드에 표시됨, 30자 내외)",
  "category": "game",
  "categoryLabel": "미니게임",
  "emoji": "🃏",
  "path": "games/memory-match/index.html",
  "minutes": 1,
  "date": "2026-12-23",
  "isNew": true,
  "tags": ["기억력", "집중력"]
}
```

| 필드 | 설명 |
| --- | --- |
| `id` | 고유 영문 슬러그 |
| `title` | 카드 제목 (페이지 `<h1>`과 맞추기) |
| `subtitle` | 카드에 보이는 한 줄 설명 |
| `category` | `"test"` 또는 `"game"` (탭 필터에 사용) |
| `categoryLabel` | 카드에 표시할 카테고리 이름 (`테스트` / `미니게임`) |
| `emoji` | 카드 아이콘 이모지 1개 |
| `path` | 허브 기준 상대 경로 (`tests/.../index.html` 또는 `games/.../index.html`) |
| `minutes` | 예상 소요 시간(분) — 카드에 `⏱ N분`으로 표시 |
| `date` | 공개일 `YYYY-MM-DD` — 최신순 정렬 기준 |
| `isNew` | `true`면 카드에 **신작** 배지 표시 (보통 최신 1~2개만 `true`) |
| `tags` | 검색·관리에 쓰는 키워드 배열 |

새 항목을 올릴 때 이전 항목들의 `isNew`는 `false`로 바꿔 주세요.
`updatedAt`도 새 날짜로 갱신합니다.

### 3) 사이트맵 갱신 (권장)

`sitemap.xml`에 새 페이지의 `<url>` 항목을 하나 추가합니다. (도메인 자리표시자는 아래 "도메인 바꾸기" 참고)

### 4) 커밋 → 푸시

```bash
git add .
git commit -m "feat: add memory-match game"
git push
```

GitHub에 푸시하면 연결된 Cloudflare Pages(또는 GitHub Pages)가 1~2분 안에 자동으로 다시 배포합니다.

## 광고 슬롯 (Google AdSense)

지금은 심사 전이라 **가짜 광고 박스 없이 주석만 비워 두었습니다.** 승인 후 아래 주석 자리에 애드센스 광고 코드를 넣으면 됩니다.

- `index.html`: `<!-- AD_SLOT_TOP -->` (헤더 아래), `<!-- AD_SLOT_BOTTOM -->` (목록 아래 · 푸터 위)
- `tests/spending-mbti/index.html`, `games/reaction-speed/index.html`: 상단 · 하단 각 1개

`<head>` 안에 애드센스 확인 스크립트를 추가하고, 각 주석 자리에 `<ins class="adsbygoogle" ...>` 코드를 붙여 넣으세요.

## 배포

### Cloudflare Pages (추천)

1. [Cloudflare 대시보드](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**에서 `minjooong/daily-play-hub` 저장소를 선택합니다.
2. 빌드 설정에서 Framework preset은 **None**, Build command는 **비움**, Build output directory는 **`/`** 로 둡니다.
3. **Save and Deploy**를 누르면 `https://daily-play-hub.pages.dev` 형태의 주소로 바로 열립니다. (이후 `main`에 푸시할 때마다 자동 배포)

### GitHub Pages (선택)

저장소 **Settings → Pages → Build and deployment**에서 Source를 **Deploy from a branch**, Branch를 **`main` / `/ (root)`**로 저장하면
`https://minjooong.github.io/daily-play-hub/` 에서 열립니다. (모든 링크가 상대 경로라서 두 배포 방식 모두에서 루트 `/` 링크를 쓰지 않고 동작합니다.)

### 도메인 바꾸기 (커스텀 도메인 연결 시)

지금 `robots.txt`와 `sitemap.xml`에는 예시 주소 `https://daily-play-hub.pages.dev`가 들어 있어요. 커스텀 도메인을 연결하면 아래처럼 한 번에 바꿀 수 있습니다.

```bash
grep -rl "https://daily-play-hub.pages.dev" . --include="*.txt" --include="*.xml" \
  | xargs sed -i 's|https://daily-play-hub.pages.dev|https://내도메인.com|g'
```

- `og:image`는 지금 상대 경로(`assets/og-*.png`, `../../assets/og-*.png`)예요. 공유 미리보기가 좋아지려면 도메인 연결 후 각 페이지 `<head>`의 `og:image`를 `https://내도메인.com/assets/og-....png` 같은 절대 주소로 바꿔 주세요.
- 도메인을 연결한 뒤에는 `<head>`에 `og:url`과 `<link rel="canonical">`을 추가하는 것도 좋습니다.
- 애드센스는 무료 기본 주소(`*.pages.dev`)보다 **커스텀 도메인**에서 승인이 수월합니다.

## 현재 콘텐츠

| 구분 | 제목 | 경로 |
| --- | --- | --- |
| 미니게임 | 2048 퍼즐 (숫자 합치기) | `games/merge-2048/index.html` |
| 미니게임 | 1 to 50 스피드 터치 | `games/one-to-fifty/index.html` |
| 미니게임 | 과일 합치기 (수박게임 스타일) | `games/fruit-merge/index.html` |
| 미니게임 | 자모 워들 (한글 6자모 퍼즐) | `games/jamo-wordle/index.html` |
| 미니게임 | 사과게임 10 (드래그 퍼즐) | `games/apple-ten/index.html` |
| 테스트 | 내 스트레스 대처 유형 테스트 (1분 컷) | `tests/stress-style/index.html` |
| 미니게임 | 초성 퀴즈 스피드 테스트 | `games/choseong-quiz/index.html` |
| 테스트 | 내 음식 취향 테스트 (1분 컷) | `tests/food-style/index.html` |
| 미니게임 | 사칙연산 스피드 테스트 | `games/math-speed/index.html` |
| 테스트 | 내 수면·아침 루틴 테스트 (1분 컷) | `tests/morning-routine/index.html` |
| 미니게임 | 10초 타이밍 정확도 테스트 | `games/ten-second-stop/index.html` |
| 테스트 | 내 카톡 스타일 테스트 (1분 컷) | `tests/kakao-style/index.html` |
| 미니게임 | 숫자 기억력 테스트 | `games/number-memory/index.html` |
| 테스트 | 내 여행 성향 테스트 (1분 컷) | `tests/travel-style/index.html` |
| 미니게임 | 색깔 감각 테스트 | `games/color-sense/index.html` |
| 테스트 | 내 소비 성향 테스트 (1분 컷) | `tests/spending-mbti/index.html` |
| 미니게임 | 순간 반응속도 테스트 | `games/reaction-speed/index.html` |

- 2048 퍼즐 (숫자 합치기): 4×4 보드에서 같은 숫자를 합쳐 2048을 만드는 숫자 퍼즐. 스와이프(모바일 터치)·방향키/WASD·화면 방향 버튼 조작, 90% 2/10% 4 랜덤 타일, 한 턴 1회 병합(2 2 2 2 → 4 4), 점수 합산·최고 타일 표시, 되돌리기 최대 3회(남은 횟수 배지), 2048 달성 축하 오버레이(컨페티·팡파레·계속 도전하기/결과 공유하기), 이동 불가 시 게임오버 결과 화면, 5단계 티어(숫자 입문자~2048 레전드), 최고 점수·최고 타일 로컬스토리지 저장(`daily-play-hub:merge-2048-best:v1`), `?target=점수` 도전 링크, Web Audio 효과음·음소거 토글, 타일 팝·새 타일 등장·보드 펀치·`+N` 점수 플로팅.
- 1 to 50 스피드 터치: 5×5 숫자판에 1~25가 랜덤 배치되고 숫자를 누르면 그 자리에 26~50 중 새 숫자가 즉시 등장(소진 후 빈칸). 1을 누르는 순간 타이머 시작 → 50을 누르는 순간 0.001초 정밀도로 종료, 다음 숫자 표시·실시간 경과 시간·실수 시 흔들림+실수 카운트·10콤보마다 피버 효과·Web Audio 틱/클리어 사운드·음소거 토글, 숫자가 바뀌어도 0.00px 고정 레이아웃, 5단계 티어(인간 스탑워치~느긋한 탐험가), 최고 기록 로컬스토리지 저장, `?target=초` 도전 링크.
- 과일 합치기 (수박게임 스타일): 같은 과일이 닿으면 팡! 한 단계 위 과일로 합쳐지는 수박게임 스타일 물리 퍼즐. 체리→수박 11단계 진화(캔버스 일러스트·표정), 자체 2D 원-원 충돌 엔진(중력·벽·임펄스·마찰), 드래그 조준선+떼면 투하·쿨타임 0.45초·다음 과일 미리보기, 데드라인 위 2.0초 체류 시 게임오버(방금 떨어진 과일 0.4초 유예), 5단계 티어(과일 새싹~수박 마스터), 최고 점수·최고 과일 로컬스토리지 저장, `?target=점수` 도전 링크, 진화 도감 미니 바, Web Audio 효과음·음소거 토글.
- 자모 워들 (한글 6자모 퍼즐): 자모가 정확히 6개인 한글 단어를 6×6 보드에서 맞히는 한글 워들 스타일 퍼즐. 정답 풀 1,800개(일상 명사) · 허용 포함 사전 21,123단어 · 고정 셔플 순환으로 1,800일 동안 오늘의 단어 중복 없음(2027-01-01 #1 인형). 초성 14자·중성 12자·종성 14자 온스크린 자모 키보드 + PC 두벌식 자판, 조합 미리보기, 워들 2-pass 중복 자모 판정(🟩🟨⬜), 타일 뒤집힘·팝·흔들림·정답 컨페티, Web Audio 효과음·음소거 토글, 한국 시간 자정 기준 오늘의 단어 + 무한 연습, 5단계 티어(한글 신~기적의 클리어)·실패 티어, 공유 복사·토스트, 연속 기록·시도 분포 통계 로컬스토리지 저장.
- 사과게임 10 (드래그 퍼즐): 120초 타임어택, 10×12 사과밭(120개)에서 드래그한 사각형 안 사과 숫자 합이 10이면 팡! · 한 방 3개 이상 트리플!/쿼드! · 연속 콤보 · 섞기 2회 · 5단계 티어(사과 씨앗~전설의 사과 마스터) · 최고 기록 로컬스토리지 저장 · `?target=점수` 도전 링크.
- 스트레스 대처 유형 테스트: 8문항, 3개 축(해결↔충전 · 혼풀↔수다 · 차분↔발산) 조합으로 8가지 멘탈 충전 캐릭터·3축 게이지·맞춤 멘탈 충전 루틴·찰떡/환장 힐링 친구 도출. 결과 링크 복사·공유 링크(`?type=코드`) 지원.
- 초성 퀴즈 스피드 테스트: 60초 타임어택, 4지선다 초성 퀴즈(PC 1~4 숫자키). 음식·동물·나라·도시·일상 사물 4개 카테고리 100단어(한 판 중복 없음), 같은 카테고리·비슷한 글자 수·다른 초성 오답 보기, 오답 -3초·패스 -2초·힌트 3회(첫 글자 공개)·연속 콤보·5단계 티어(초성 입문자~인간 국어사전)·최고 기록 로컬스토리지 저장.
- 음식 취향 테스트: 8문항, 3개 축(모험↔단골 · 자극↔담백 · 함께↔혼밥) 조합으로 8가지 미식 캐릭터·3축 게이지·추천 메뉴/맛집 팁·찰떡/환장 밥친구 도출. 결과 링크 복사·공유 링크(`?type=코드`) 지원.
- 사칙연산 스피드 테스트: 60초 타임어택, 4지선다 버튼(PC 1~4 숫자키)으로 덧셈·뺄셈·곱셈·깔끔한 나눗셈 암산. 초반 1~5문제 → 중반 6~15문제 → 후반 16문제+ 난이도 상승, 오답 -3초 페널티·연속 콤보·5단계 티어(손가락 총출동~인간 계산기)·최고 기록 로컬스토리지 저장.
- 수면·아침 루틴 테스트: 8문항, 3개 축(얼리버드↔올빼미 · 단번기상↔스누즈 · 루틴파↔즉흥파) 조합으로 8가지 아침 캐릭터·3축 게이지·아침 꿀팁·찰떡/환장 룸메이트 도출. 결과 복사·공유 링크(`?type=코드`) 지원.
- 10초 타이밍 정확도 테스트: 숫자가 1.5초 뒤 `??.??`로 가려지는 타이밍 게임. 속으로 10초를 세어 10.00초에 멈추기, 3라운드 평균 오차·5단계 티어(인간 원자시계~시간 여행자)·최고 기록 로컬스토리지 저장.
- 카톡 스타일 테스트: 8문항, 3개 축(칼답↔숙성 · 리액션↔담백 · 주도↔관찰) 조합으로 8가지 카톡 캐릭터·3축 게이지·찰떡/환장 카톡 친구 도출. 결과 복사·공유 링크(`?type=코드`) 지원.
- 숫자 기억력 테스트: 4×5 격자(20칸), 숫자 4개부터 시작해 1을 누르면 숫자가 사라지는 침팬지 테스트 방식. 최대 20개·하트 3개·5단계 기억력 티어·최고 기록 로컬스토리지 저장.
- 여행 성향 테스트: 8문항, 3개 축(계획↔즉흥 · 액티브↔힐링 · 경험↔가성비) 조합으로 8가지 여행 캐릭터·3축 게이지·찰떡/환장 동행자 도출. 결과 복사·공유 링크(`?type=코드`) 지원.
- 색깔 감각 테스트: 60초 타임어택, 단계가 올라갈수록 격자 확대·색 차이 축소(-3초 페널티), 5단계 색감 티어·최고 기록 로컬스토리지 저장.
- 소비 성향 테스트: 8문항, 3개 축(충동↔계획 · 경험↔실속 · 혼자↔함께) 조합으로 8가지 캐릭터 도출. 결과 복사·공유 링크(`?type=코드`) 지원.
- 반응속도 테스트: 3라운드 평균(ms), 티어(치타급/게이머급/평균/여유파/느긋파), 최고 기록 로컬스토리지 저장, 성급한 클릭 시 경고 후 재도전.
