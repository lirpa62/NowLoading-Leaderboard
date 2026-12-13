# 개발 가이드

[프로젝트 소개](../README.md) · [배포·운영](deployment.md) · [기록 검증](verification.md)

## 시작하기

Node.js 22 이상과 Python 3를 준비합니다. 런타임 라이브러리 설치 없이 정적 파일을 빌드합니다.

```bash
node scripts/build.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

- 메인: http://localhost:8765/
- 등록: http://localhost:8765/submit.html
- 상태 조회: http://localhost:8765/status.html

공용 API에 허용된 로컬 출처는 `http://localhost:8765`입니다. `file://`은 출처가 `null`이 되며,
다른 포트나 `127.0.0.1` 주소는 허용 출처와 달라 검색 응답을 읽지 못할 수 있습니다.
소스 수정 후 빌드를 다시 실행하고 브라우저를 새로고침합니다.

## 소스와 공개 파일

| 소스 | 역할 | 빌드 후 공개 경로 예시 |
| --- | --- | --- |
| `src/pages/` | 메인·등록·상태·404 페이지 | `/index.html`, `/submit.html` |
| `src/styles/` | 공통 테마·메인·폼 스타일 | `/theme-95.css`, `/index.css` |
| `src/scripts/` | 페이지 동작과 공유 UI | `/leaderboard.js`, `/submission.js` |
| `src/images/badges/` | 채널·클리어·최초 달성 배지 | `/badge-clear.svg` |
| `src/images/medals/` | 1~3위 메달 | `/medal-1.svg` |
| `src/images/guides/` | 시간·배지 증빙 예시 | `/loading-time-example.png`, `/badge-proof-ending.png` |
| `src/images/icons/` | 파비콘·기본 프로필 | `/favicon.ico`, `/favicon-96x96.png` |
| `src/images/og-image.png` | 공유 미리보기 | `/og-image.png` |
| `public/` | 캐시·크롤링·사이트맵 설정 | `/_headers`, `/robots.txt`, `/sitemap.xml` |
| 루트 `data.js`, `records.json` | 승인 기록과 배포 확인 | `/data.js`, `/records.json` |

[`scripts/build.mjs`](../scripts/build.mjs)의 `sourceGroups`가 공개 파일 목록입니다.
소스 디렉터리를 분리해도 **빌드 결과는 기존 파일명으로 `dist/` 루트에 배치**합니다.
HTML·JavaScript의 자산 주소는 이 공개 경로를 기준으로 작성합니다.

새 공개 파일은 알맞은 소스 디렉터리에 넣고 `sourceGroups`에도 등록합니다.
공개 파일명은 서로 달라야 합니다. 필수 입력 파일이 없으면 이전 빌드 결과를 지우기 전에 중단합니다.
`docs/`, `screenshots/`, `tests/`와 등록하지 않은 파일은 배포 결과에 포함하지 않습니다.

루트 `data.js`와 `records.json`은 운영 서버가 쓰는 경로입니다. 다른 폴더로 옮기거나
빌드에서 내용을 수정하지 않습니다. 두 파일이 없는 새 체크아웃도 빌드할 수 있지만,
운영에서는 발행된 기록과 확인 파일을 함께 배포합니다.

## 스크립트 역할

| 파일 | 주요 동작 |
| --- | --- |
| [`index.js`](../src/scripts/index.js) | 로딩 연출·바탕화면 아이콘·검토 중 목록 |
| [`chart-distribution.js`](../src/scripts/chart-distribution.js) | 시간 구간 집계·정수 단위 비교·버블 겹침 방지 배치 |
| [`leaderboard.js`](../src/scripts/leaderboard.js) | 순위·차트·통계·배지·기록 메뉴·전작 기록 |
| [`live-records.js`](../src/scripts/live-records.js) | 공개 배포 버전 확인·스냅샷 검증·분산 주기·숨김/오프라인 중단·재시도 |
| [`record-updates.js`](../src/scripts/record-updates.js) | 24시간 새 기록·갱신 구분과 정수 1/100초 단축 시간 |
| [`leaderboard-panels.js`](../src/scripts/leaderboard-panels.js) | 차트·풍선컵 확대, 최소화·복원, 열 너비 조절 |
| [`speedrun-window.js`](../src/scripts/speedrun-window.js) | 스피드런 창 열기·이동·크기 조절 |
| [`submit.js`](../src/scripts/submit.js) | 이름 자동완성·프로필·팔로워별 후보 선택·리그별 입력 |
| [`submission.js`](../src/scripts/submission.js) | Turnstile·채널 조건 확인·접수·추가 증빙·상태 조회 |
| [`form-inputs.js`](../src/scripts/form-inputs.js) | Win95 달력·숫자 증감 버튼·다시보기 구간 직렬화 |
| [`form-enhancements.js`](../src/scripts/form-enhancements.js) | 전작 색상·클립 미리보기·소유 채널 대조·입력 피드백 |
| [`common-ui.js`](../src/scripts/common-ui.js) | 공통 툴팁·배지 이미지 안내 |
| [`window-ui.js`](../src/scripts/window-ui.js) | 창 너비·최대화·그룹 스크롤 |
| [`page-transition.js`](../src/scripts/page-transition.js) | 내부 페이지 이동 시 로딩 창 |

스크립트는 HTML에서 순서대로 로드하는 일반 JavaScript입니다. 기존 전역 연결과
`defer` 순서를 유지합니다. `status.html`에서도 제출 스크립트를 공유하며, 폼 존재 여부로 분기합니다.

빌드는 `scripts/record-snapshot.mjs`로 루트 `data.js`의 JSON 할당을 **실행하지 않고 파싱**합니다.
`records.json`의 버전·기록 ID 목록과 대조한 뒤 `record-bootstrap.js`, `record-version.json`,
`record-snapshots/<SHA-256>.json`을 `dist/`에 생성합니다. 원본 기록 두 파일은 수정하지 않습니다.
브라우저는 버전·스키마·내용 해시를 확인한 뒤 새 스냅샷을 반영합니다.
기존 목록 행은 내용이 같으면 재사용하며, 검색 결과를 다시 계산할 때 강제 스크롤하지 않습니다.
선택한 차트의 기록이 바뀔 때만 차트·통계를 갱신하고 전체 막대 채우기 애니메이션은 재생하지 않습니다.

## UI 동작 기준

- 차트는 명예의 전당·풍선컵·스피드런을 각각 비교합니다. 스피드런은 정수 1/100초로 순위·통계를 계산하고 기록·평균·최소·최대를 소수점 둘째 자리까지 표시합니다. 별도 스피드런 창도 유지합니다.
- 차트의 ‘기록 비교 / 시간 분포’를 전환할 수 있습니다. 분포는 실제 시간 구간별 인원을 버블 면적·진하기로 나타내며, 화면 너비에 따라 구간을 바꾸지 않습니다. 세로 위치는 겹침 방지용이고 평균선은 실제 평균 시간 위치에 표시합니다. 구간 목록에서 기록 메뉴와 개별 기록 비교로 이동할 수 있습니다. 확대 분포에서는 화면 여유에 따라 원을 최대 2.4배 키우며 면적/인원 비율을 유지합니다. 빈 구간이 3개 이상 연속되면 `//`로 시간축을 압축하고 범위를 툴팁으로 표시합니다. 평균도 같은 축에 매핑하며 생략 범위 안이면 안내를 붙입니다. 기본 보기 복원 시 선형 축과 원 크기로 돌아갑니다.
- 목록 검색은 전체 순위를 유지하고 일치 항목으로 이동합니다. Enter로 다음 일치 항목을 찾습니다.
- 기록 행을 누르면 차트의 해당 기록을 약 3초간 강조합니다. 이름 메뉴와 배지 도움말은 별도로 조작합니다.
- 차트는 리그를 처음 표시할 때 0.6초간 채워집니다. 같은 리그 재선택·확대·복원에는 재생하지 않으며 동작 줄이기 설정을 따릅니다.
- 평균 프로필은 평균 바로 아래·위 기록을 하나씩 선택합니다. 정확히 같은 기록이 있으면 한 명만 표시하며, 동점은 접수 번호로 대표를 고릅니다.
- 평균선은 버튼으로 켜고 끄며 리그 전환·확대·복원 시 선택 상태를 유지합니다. 막대 위 점선은 반올림 전 평균/최대 비율을 사용하고 표시 시간만 리그 단위로 반올림합니다.
- 확대 차트는 기본으로 ‘한눈에 보기’를 사용합니다. 스트리머·막대·시간을 한 행에 배치하고 화면에 따라 최대 두 열로 나눕니다. 글꼴을 통째로 축소하지 않으며, 행 높이 24px를 확보할 수 없으면 안내와 함께 스크롤 가능한 ‘자세히 보기’로 표시합니다. 보기 방식은 직접 전환할 수 있습니다.
- 기본 차트 높이 상한은 380px, 풍선컵 목록은 270px입니다. 기본 데스크톱 너비에서 풍선컵 5행과 명예의 전당 16행을 온전히 표시하며, 좁은 창은 줄바꿈에 따라 달라집니다.
- 메인 안내는 높이를 제한해 스크롤하고 상세 설명은 접어 둡니다. 등록 폼의 그룹은 내용 높이를 유지합니다.
- 바탕화면 아이콘은 더블클릭으로 실행합니다. 선택·드래그·영역 선택을 지원하고, 위치는 같은 탭의 `sessionStorage`에 저장합니다.
- 전작 링크는 동의 확인 창을 거칩니다. 좁은 화면에서는 바탕화면 아이콘 대신 내부 이동 버튼을 제공합니다.
- 글꼴은 굴림·macOS 한글 시스템 글꼴 등 운영체제 기본 글꼴입니다. 밝은 이름 색상은 표시 색상만 보정하고 원본 색상과 차트 색상은 유지합니다.
- 진엔딩 배지 이름은 다른 배지처럼 마우스·키보드 포커스로 표시합니다. 안내 문구에는 실제 배지 3개 이미지가 연결됩니다.
- 스피드런 목록·차트는 이전 개인 최고 기록과 단축 시간을 표시합니다. 갱신 횟수 배지는 달성 배지 오른쪽에 두며 최초 등록은 0회입니다. 승인된 개인 최고 기록만 집계하고 동률·느린 시도·취소된 기록은 제외합니다.
- 최초 공개 후 24시간 동안 각 리그의 차트·목록에 NEW를 표시합니다. 스피드런 갱신에는 NEW RECORD도 표시하며 바탕화면 아이콘·창 열기 버튼으로도 알립니다. 시간 분포에는 새 기록이 포함된 구간을 표시합니다. 링크 수정·재발행으로 표시 시간을 연장하지 않습니다.

## 이미지 관리

직접 그린 SVG 배지·메달과 실제 게임 화면의 증빙 예시는 다른 폴더에 둡니다.
증빙 예시에는 배지·결과 시간 등 필요한 게임 화면만 사용합니다.

파비콘 원본은 `src/images/icons/favicon.svg`입니다. PNG는 96×96,
ICO는 16·32·48·96px 프레임을 포함합니다. 원본을 수정하면 래스터 파일도 갱신합니다.
공유 이미지 원본은 [`scripts/og-image.html`](../scripts/og-image.html)이며, 1200×630으로 내보낸 결과를
`src/images/og-image.png`에 저장합니다. `screenshots/`는 README용 실제 UI 캡처입니다.

## 검증

```bash
node --test tests/*.test.mjs
node scripts/build.mjs
```

분포 테스트는 구간 경계·중복 집계 방지·0.01초 정밀도·빈 데이터·버블 면적·충돌 없는 배치와 크기 변경 시 구간 보존을 확인합니다.
빌드 테스트는 기존 공개 경로, 기록 원본 보존, 기록 미생성 상태의 빌드,
필수 자산 누락 시 기존 출력 보존, 문서 제외와 다른 작업 디렉터리에서의 CLI 실행을 확인합니다.

브라우저에서는 메인·등록·상태·404 페이지의 CSS/JS/이미지 로딩, PC·모바일 레이아웃,
창 확대·최소화, 검색·도움말과 폼 상태 전환을 확인합니다.
운영 DB에 임의 기록을 만들거나 시험용 Discord 알림을 보내지 않고 모의 응답·읽기 전용 조회로 점검합니다.
