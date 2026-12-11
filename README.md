# 끝나지않는NowLoading 리더보드

[끝나지않는NowLoading](https://store.steampowered.com/app/4731230/NowLoading/?l=koreana)
(개발: べすとまん, 2026년 출시) 의 클리어 기록 리더보드입니다.

[이용약관에 동의하고 싶어 리더보드](https://agreeee-leaderboard.netlify.app)
의 후속작 버전입니다.

## 현재 상태

**게임이 출시되었습니다.** 기록 등록·상태 조회와 클립 자동 판독을 제공합니다.
이름을 입력하면 공용 서버의 치지직 채널 검색으로 후보를 표시하며, 선택하면
채널 주소를 채웁니다. 후보에는 사각 프로필 이미지와 닉네임 오른쪽의
파트너·챌린저 SVG 배지를 표시하며, 이미지가 없거나 로딩에 실패하면 기본
사람 아이콘을 표시합니다. 배지는 외부 PNG 대신 직접 만든 SVG를 사용합니다.
검색 준비와 조회 중에는 Windows 95 스타일의 블록 로딩바를 표시합니다.
입력 후 300ms가 지나면 검색하며, 1분 이내에 조회한 같은 이름은 대기나
추가 API 요청 없이 캐시된 후보를 즉시 표시합니다.
한글의 마지막 글자가 조합 중이어도 엔터나 클릭 없이 자동으로 검색합니다.
시간과 날짜는 넓은 화면에서 나란히, 좁은 화면에서 위아래로 배치합니다.
엔딩 관련 문구는 블러 처리하며 클릭 또는 Enter·Space로 확인할 수 있습니다.
선택한 리그의 팔로워 기준 미달 또는 팔로워 수 확인 불가
후보는 마우스·키보드로 선택할 수 없으며, 리그 변경으로 기준에 미달하면 기존
선택을 해제합니다. 채널 선택은 소유권 인증이나 기록 접수가 아닙니다.
게임의 소재에 맞춰
**로딩이 끝나지 않는 화면**을 보여 줍니다. 진행률은 99% 에
가까워질수록 느려지며 절대 100% 가 되지 않습니다.

등록 폼에 준비한 항목:

- 명예의 전당 — 본편 클리어 배지 필수 (치지직 팔로워 3,000명 이상)
- 풍선컵 — 풍선 숏컷 사용 기록 (치지직 팔로워 3,000명 이상)
- 로딩에 쓴 시간
- 클리어 날짜 (표시용, 순위에는 반영하지 않음)
- 본편 클리어 배지 획득 여부 / 진엔딩 배지 획득 여부 (선택)
- 숏컷 사용 후 노풍선 재도전 여부
- 캐주얼 모드 여부 (등록 불가)

두 리그 모두 게임 결과 화면의 **로딩에 쓴 시간이 짧은 순**으로 순위를 매깁니다.
클리어 날짜는 기록과 함께 표시하며 순위 산정이나 동률 비교에 사용하지 않습니다.
명예의 전당은 본편 클리어 배지가 필수이며, 진엔딩 배지는 선택 달성 항목입니다.
풍선컵은 풍선 숏컷을 사용한 기록만 등록할 수 있습니다. 증빙은 결과 화면과
획득 배지를 확인할 수 있는 **클립 또는 다시보기**입니다.

서버가 입력·팔로워·클립 채널을 확인하고, FFmpeg와 Tesseract로 결과 시간을
판독하며 NumPy로 배지 이미지를 비교합니다. 같은 채널·리그에서는 승인된 기록 중
가장 빠른 기록을 표시하며, 같은 시간은 공동 순위입니다.

### 클립 자동 판독·등재

운영 OCR은 Codex나 외부 유료 AI 호출이 아니라 서버의 **FFmpeg + Tesseract**가
처리합니다. 배지 이미지는 **Pillow + NumPy**로 크기를 맞춰 비교합니다.
입력 시간과 여러 프레임의 판독값, 리그별 배지, 채널명·클립 소유 채널·현재
팔로워 3,000명 이상이 일치하면 자동 승인합니다. 명예의 전당은 두 번째 본편
클리어 배지를 확인하고 풍선컵은 첫 번째 로딩 클리어 배지 하나만 있어도 인정합니다.
풍선컵의 본편·추가 엔딩·노풍선 재도전 체크 항목은 선택할 수 없습니다.
자동 등재된 기록도 관리자 사후 확인 결과 사실과 다르거나 등록 기준에
맞지 않으면 취소될 수 있습니다.

노풍선 재도전·선택 엔딩 배지 여부는 관리자 검토로 남깁니다. 다시보기만 제출하면
OCR 작업을 만들지 않고 바로 수동 승인 대기로 접수합니다. 화면 가림, 판독 불일치,
조회 실패도 자동 승인하지 않습니다. 시간과 배지가 다른 클립에 있으면 같은 채널의
추가 클립을 함께 제출할 수 있습니다. 풍선 사용 사실은 제출자가 확인하며 사후 검토 대상입니다.
자동 판독은 클립당 3분·150MB 이내로 제한하며, 작업은 서버에서 한 번에 한 건씩
처리합니다. 긴 영상이나 한도 초과 영상은 관리자 검토 대상입니다.

접수 후 같은 화면의 로딩바로 판독 대기·판독 중·승인과 배포 대기를 안내합니다.
배지가 확인되지 않으면 관리자 승인까지 보류된다는 이유를 표시하고 배지 클립을
추가할 수 있습니다. 추가 제출은 접수 때 발급한 소유 토큰과 새 Turnstile 인증이
필요합니다. 토큰은 해당 브라우저 탭의 sessionStorage에 보관하며 공개 조회 응답에는
노출하지 않습니다. 탭을 닫아 토큰이 없으면 관리자 승인을 기다립니다.
승인·취소 변경은 약 30초 간격으로 묶어 `data.js`와 `records.json`을 Git에 발행하며,
Pages 자동 배포가 이어집니다. 발행 실패는 다음 주기에 재시도합니다.
사용자 화면에는 ‘배포 요청 완료’로 안내하고, 서버가 공개 `records.json`에서
해당 기록과 발행 버전을 확인한 뒤에만 ‘등재 완료’로 전환합니다. 확인 요청은
10초간 캐시·공유합니다. 기존의 더 빠른 기록이 표시되는 경우도 구분해 안내합니다.

차트와 순위 목록은 사각 프로필, 1~3위 메달과 함께 표시합니다. 같은 시간은 같은
메달·순위이며 날짜는 순위에 반영하지 않습니다. 프로필 주소는 발행 시 데이터에
포함해 방문자마다 채널 API를 호출하지 않습니다. 이미지가 없으면 기본 아이콘을
사용합니다. 이름을 클릭하면 채널·클립·다시보기 메뉴를 열며 없는 증빙은 비활성화합니다.
차트 리그는 Windows 95 스타일의 키보드 조작 가능한 목록에서 선택합니다.
명예의 전당과 풍선컵 검색은 전체 목록을 유지한 채 일치하는 이름을 강조하고 해당 위치로 이동합니다. Enter로 다음 일치 항목을 찾습니다.
기록 행을 누르면 차트의 해당 스트리머로 이동해 약 3초간 강조합니다. 차트는 확대 창으로
볼 수 있고 선택 리그 전체 기록의 평균·최소·최대 시간을 표시합니다. 평균은 초 단위로 반올림합니다. 최소·최대 기록의 프로필과 평균 바로 아래·위 기록의 프로필을 하나씩 보여줍니다.
반올림 전 평균과 정확히 같은 기록이 있으면 그 기록 한 명만 표시합니다. 같은 시간의
기록이 여러 개면 접수 번호가 앞선 기록을 대표로 표시하며, 평균 프로필 툴팁에 평균과의 시간 차이를 안내합니다.

같은 채널 ID의 전작 기록이 있으면 기록 메뉴에 ‘동의게임 기록보기’를 표시합니다.
팝업에는 전작의 명예의 전당·재도전·풍선컵·스피드런 기록과 증빙 링크를 보여줍니다.
등록 이름이 달라도 채널 ID가 같으면 연결하며 이름만으로 추정하지 않습니다.
각 기록 오른쪽에는 전작의 해당 리그 순위와 바로 앞·뒤 스트리머를 표시합니다.
명예의 전당은 재도전을 포함한 합산 순위, 재도전·풍선컵은 각 목록의 합산 순위,
스피드런은 명예의 전당·재도전과 스피드런 최고 기록을 병합한 회차 시간 순위를 사용합니다.
전작과 같이 동점도 목록의 연속 번호로 표시합니다. 이전 스피드런 기록의 오른쪽에는
현재 최고 기록 기준임을 안내합니다. 좁은 화면에서는 순위 패널을 기록 아래에 배치합니다.
넓은 화면에서는 상세 영역의 폭을 내용에 맞추고 앞·본인·뒤 기록을 가로로 모아 여백을 줄입니다.

차트 바는 처음 표시하거나 리그를 바꿀 때 0.6초 동안 단계적으로 채워진 뒤 고정됩니다.
같은 리그 재선택·확대·복원에는 다시 재생하지 않으며, 동작 줄이기 설정에서는 즉시 표시합니다.

이름 뒤에는 직접 만든 SVG 배지를 표시합니다. 명예의 전당은 로딩 클리어 → 본편 클리어
→ 선택 엔딩 순서, 풍선컵은 로딩 클리어 → 풍선 숏컷 순서입니다. 로딩 클리어 배지는
결과 시간과 배지 확인을 통과한 등재 기록의 공통 진행 단계를 나타냅니다. 추가 엔딩
배지는 클릭하기 전까지 블러 처리합니다.
넓은 창에서는 왼쪽의 넓은 차트 아래에 같은 너비의 풍선컵을 두고 오른쪽 명예의
전당은 두 영역 높이를 사용합니다. 창 너비가 줄면 세로 배치로 바뀝니다.
차트와 명예의 전당 사이 조절 막대를 드래그하거나 방향키로 두 열의 너비를 조절합니다.
풍선컵도 최대화 버튼으로 크게 볼 수 있습니다. 최소화하면 작업표시줄로 이동하고
차트가 빈 높이를 사용합니다. 작업표시줄 버튼으로 복원합니다.

밝은 이름 색상은 흰 배경에서 4.5:1 이상으로 보이도록 표시 색상만 보정합니다.
저장된 색상과 차트 막대의 색상은 유지합니다. 메달은 직접 만든 SVG를 사용합니다.
브라우저 기본 title 도움말은 95 스타일 툴팁으로 표시하며, 배지 문구는 실제 게임
배지의 미리보기를 제공합니다. 등록폼에서 채널을 선택하면 전작 기록의 이름 색상을
채우고, 클립 주소를 입력하면 썸네일·채널을 확인합니다. 채널 불일치는 제출 전에
안내합니다. 정상 입력은 녹색, 오류는 붉은색으로 표시하며 포커스하면 다시 수정할 수 있습니다.

새 기록 접수는 공용 서버의 기존 `DISCORD_WEBHOOK_URL`로 알립니다. 자동 판독 대기와
수동 검토 대기를 구분하고 관리자 화면 링크를 제공합니다. 중복·거부된 요청은 알리지 않으며
알림 전송 실패가 접수를 막지 않습니다.

본문은 15px의 RoundedFixedsys(둥근모) 웹폰트를 우선 사용하고, 로딩 실패 시
기존 굴림·돋움·Tahoma 계열로 대체합니다. 시간 입력칸의 기본 0은 포커스 시 비워
바로 숫자를 입력할 수 있습니다. 캐주얼 모드를 선택하면 클래식 모드 안내가
5초간 표시된 뒤 체크를 해제합니다. 제목 표시줄 오른쪽의 `Timeout 5`가
남은 초를 표시하며, 안내를 다시 열 때마다 5초부터 시작합니다. 명예의 전당을 선택하면 본편 클리어 항목이
기본 선택되며 실제 배지는 제출 증빙으로 검증합니다. 서버는 캐주얼 모드로 표시된
제출을 계속 거부합니다.

창 좌우 테두리를 드래그하거나 방향키로 너비를 조절할 수 있습니다. 최대화 버튼과
제목 표시줄 더블클릭으로 최대화·복원하며, 작업 표시줄은 유지합니다. 메인 안내는
제목을 고정하고 높이를 제한해 스크롤합니다. 등록 폼의 그룹은 높이 제한 없이
표시합니다. 검색 후보와 시간 예시는 창 밖에 표시해 잘리지 않도록 합니다.

관리자는 공용 API의 `/admin/nowloading.html`에서 증빙·판독 결과를 확인하고
승인·반려·재판독·등재 취소·즉시 발행을 처리합니다. 기존 비밀번호·Turnstile·
패스키 로그인 보호를 그대로 사용합니다. 전작 DB와 별도인 `nowloading.db`에
상태와 관리자 처리 이력을 저장하며, 판독용 임시 영상·이미지는 작업 후 삭제합니다.

운영 검증에서 결과 시간 `2:00:27`과 본편 클리어 배지 이미지를 각각 여러 프레임에서
반복 인식했습니다. 추가 회귀 검증에서는 풍월량 클립의 `5:48:34`와 송엘 클립의
`2:32:15`를 각각 두 개의 서로 다른 프레임에서 확인했습니다. 숫자 줄을 분리해
흑백 반전·이진화하고 여러 임계값의 판독이 일치해야 채택합니다. 기존 OCR이
3을 5로 읽은 사례를 포함하며, 제출 시간을 정답으로 보정하지 않습니다. 배지는
커서 유무를 구분한 표본을 비교하고 제목줄의 실제 범위도 따로 찾습니다.
설명 문구가 없어도 배지의 색·모양·배치로 판독하며, 설명 OCR도
보완 수단으로 사용합니다. 첫 번째 로딩 클리어 배지만 있는 표본은 풍선컵의 배지 조건에는
사용할 수 있지만 본편 클리어 증빙으로 인정하지 않습니다. 작은 배지·저화질·가림은
관리자 검토로 넘깁니다. 결과 화면과 배지를 몇 초간 유지하면 판독에 도움이 됩니다.
등록 폼의 시간 항목 옆 `?`를 가리키거나 키보드로 선택하면 위쪽에 결과 화면 예시를 표시합니다.

서로 다른 채널의 클립을 한 기록의 증빙으로 합치지 않습니다. 풍선이 단순히
등장하는 장면만으로 숏컷 사용을 인정하지 않습니다. 비공식 재생 API가 바뀌거나
판독에 실패하면 관리자 검토로 넘깁니다. 운영 DB에 임의의 테스트 기록을 만들지 않습니다.

### 운영 서버 설정

공용 서버에서 다음 도구를 설치합니다.

```bash
sudo apt-get install --no-install-recommends ffmpeg tesseract-ocr tesseract-ocr-kor python3-pil python3-numpy
```

서버 환경 변수에 `NOWLOADING_ENABLED=true`, `NOWLOADING_REPO_DIR`,
`NOWLOADING_DATA_JS_PATH`를 설정합니다. 저장소는 NowLoading 전용 쓰기 가능
GitHub 배포 키를 사용하며 전작의 전역 Git 설정과 분리합니다. 비밀 키는
서버에만 두고 공개 저장소에 넣지 않습니다. 설정 후 `agreeee-server`를
재시작합니다. 접수 설정 API가 활성화된 경우에만 폼의 제출·인증을 엽니다.

재시작 시 진행 중이던 판독은 다시 대기열에 넣습니다. 동시 판독은 한 건이며
영상 다운로드는 60초, 클립별 OCR은 4분으로 제한합니다. 임시 파일은 성공·실패
후 정리합니다. 발행 오류와 검토 대기 이유는 관리자 페이지에서 확인할 수 있습니다.

## 전작과 다른 점

| | 이용약관에 동의하고 싶어 | 끝나지않는NowLoading |
| --- | --- | --- |
| UI 테마 | Windows XP (Luna) | **Windows 95 / 98** |
| 저장소 | `agreeee_leaderboard` | `nowloading_leaderboard` |
| 배포 | agreeee-leaderboard.netlify.app | [nowloading-leaderboard.pages.dev](https://nowloading-leaderboard.pages.dev) |
| 제출 서버 | **공용** (`agreeee-api.duckdns.org`) | **공용** |

게임의 UI 가 95/98 계열이라 테마를 그에 맞췄습니다. XP 의 둥근 모서리와
그라데이션 대신 각진 3D 베벨과 회색(#c0c0c0)을 씁니다.

## 제출 서버는 공용입니다

OCI의 기존 서버에서 게임별 API와 DB를 분리해 운영합니다.

```
GET  /api/nowloading/config
GET  /api/nowloading/pending
POST /api/nowloading/submissions
GET  /api/nowloading/submissions/:id
```

서버 쪽 설정은 `agreeee_leaderboard/server/README.md` 의
**여러 게임 지원** 절을 참고하세요.

## 구조

```
index.html      리더보드 (로딩 연출 + 차트/명예의 전당/풍선컵)
submit.html     기록 등록 요청 (Turnstile 인증 후 접수)
status.html     접수 번호로 자동 판독·검토·등재 상태 조회
theme-95.css    Windows 95/98 테마
index.css       레이아웃, 바탕화면 아이콘
index.js        로딩 연출, 검토 중 목록 조회, 아이콘 동작
leaderboard.js  시간 기준 순위·클리어 날짜·증빙·배지 표시
leaderboard-panels.js  차트·풍선컵 확대, 열 너비 조절, 작업표시줄 최소화
common-ui.js    마우스·키보드 커스텀 툴팁과 배지 이미지 안내
form-enhancements.js  전작 색상 자동 입력, 클립 미리보기·채널 대조, 입력 피드백
submission.js   인증·접수·상태 조회
data.js         서버가 승인된 기록으로 생성하는 정적 피드
records.json    공개 반영 버전·등재 기록 번호 확인
page-transition.js  페이지 전환 시 95 스타일 로딩 창
spoiler.js      클릭·키보드로 스포일러 문구 확인
window-ui.js    창 너비 조절·최대화·복원·그룹 스크롤
favicon.svg     진행 막대 모양 아이콘 (테마에 맞춰 직접 그림)
```

바탕화면 왼쪽 아이콘은 Win95 의 실제 동작을 따릅니다.

- 한 번 클릭: 선택만 (네이비 배경 + 점선)
- **더블클릭**: 전작 리더보드로 이동
- **드래그**: 자유롭게 옮길 수 있고, 4px 격자에 맞춰집니다.
  옮긴 자리는 `sessionStorage` 에 남아 같은 탭에서만 유지되고,
  다시 방문하면 늘 제자리에서 시작합니다.
- 바탕 클릭: 선택 해제
- **바탕 드래그**: 점선 선택 사각형이 그려지고, 닿은 아이콘이
  선택됩니다.

전작 아이콘을 실행하면 Win95 스타일 확인 창이 뜹니다. 원작의
'이용약관 동의' 를 오마주한 것으로, **동의해야만** 이동합니다.

창과 겹치는 좁은 화면(1100px 미만)에서는 숨기고, 대신 창 안에 같은
곳으로 가는 버튼이 나타납니다. 그 버튼도 같은 확인 창을 거칩니다.

`data.js`는 빈 목록으로 시작하며, 서버가 승인·취소된 기록을 반영해 갱신합니다.

## 로컬 미리보기

파일을 `file://`로 직접 열면 브라우저 출처가 `null`이 되어 공용 API의
검색 응답을 읽을 수 없습니다. 공개 파일을 빌드한 뒤 로컬 HTTP 서버로
확인하세요.

```bash
node scripts/build.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

브라우저에서 `http://localhost:8765/submit.html`을 열면 스트리머 검색을
사용할 수 있습니다. 공용 API에 허용된 출처는 `http://localhost:8765`이므로
`127.0.0.1` 주소나 다른 포트로 접속하면 검색 응답을 읽을 수 없습니다.
소스 파일을 수정하면 빌드 명령을 다시 실행하고 페이지를 새로고침하세요.

## 검색 노출

메인 페이지는 게임 소개와 리그별 참가 기준을 HTML 본문으로 제공하며,
대표 주소(canonical), 공유 메타 정보, 제목 구조, 사이트·페이지 설명의
JSON-LD를 포함합니다. `robots.txt`에서 `sitemap.xml`을 안내하고,
사이트맵에는 검색 대상으로 삼는 메인 페이지만 넣습니다.
등록·조회 페이지는 기존 `noindex`를 유지합니다.

배포 후 Google Search Console에서 Pages 운영 주소의 소유권을 확인하고
`https://nowloading-leaderboard.pages.dev/sitemap.xml`을 제출하세요.
검색 등록과 노출 순위, AI 답변 인용은 보장되지 않습니다.
Google은 `meta keywords`를 검색 순위에 사용하지 않으며,
AI 검색에도 기본 SEO 원칙을 적용합니다.
([SEO 기본 가이드](https://developers.google.com/search/docs/fundamentals/seo-starter-guide),
[AI 검색 가이드](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide),
[사이트맵 제출](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap))

## Cloudflare Pages 배포

운영 주소는 **https://nowloading-leaderboard.pages.dev** 입니다.
프런트엔드만 Pages로 옮기며, 공용 OCI 제출 서버와 Git 발행 방식은
그대로 사용합니다. GitHub `main` 브랜치에 푸시하면 Pages가 자동 배포합니다.

### Netlify에서 이전한 이유

공개 리더보드는 정적 파일로 제공하고 제출·검토 API는 OCI에서 처리하므로,
프런트엔드 호스팅을 옮겨도 기존 서버와 Git 발행 구조를 유지할 수 있습니다.
전작과 비슷한 트래픽 및 잦은 기록 갱신을 무료 범위에서 운영하기 위해
Cloudflare Pages를 선택했습니다.

2026년 12월 확인한 Netlify 크레딧 요금제의 Free 플랜은 월 300크레딧이며,
성공한 운영 배포 1회당 15크레딧, 전송량 1GB당 20크레딧을 사용합니다.
운영 배포만 월 20회 해도 기본 제공량이 소진됩니다. 전작에서 기록한
약 일주일간 226GB의 전송량이 다시 발생한다면, 전송량만으로
4,520크레딧이 필요합니다. 이는 같은 방문자 수가 반드시 같은 전송량을
발생시킨다는 예측이 아니라 전작의 실제 전송량을 적용한 비교입니다.
([Netlify 무료 플랜](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/),
[크레딧 계산](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/))

Cloudflare Pages Free는 월 500회 빌드를 제공하며, 정적 파일 요청과
전송량은 무료·무제한으로 제공합니다. 따라서 이 프로젝트처럼 공개
트래픽 대부분이 정적 파일이고 기록 변경을 Git 푸시로 배포하는 구조에
적합합니다. Pages Functions 등 서버 실행 기능에는 별도의 Workers 한도가
적용되며, 현재 프로젝트는 공용 OCI API를 사용합니다.
([빌드 한도](https://developers.cloudflare.com/pages/platform/limits/),
[정적 요청 요금](https://developers.cloudflare.com/pages/functions/pricing/),
[전송량 안내](https://www.cloudflare.com/products/pages/))

### 빌드와 배포 설정

```bash
node scripts/build.mjs
```

별도 패키지 설치 없이 Node.js로 실행합니다. `scripts/build.mjs`가 공개
HTML·CSS·JavaScript·아이콘과 `_headers`만 `dist/`에 복사합니다.
`data.js`와 `records.json`을 함께 배포하며, 파일이 없어도 빌드할 수 있습니다.
공개 자산을 추가할 때는 빌드 스크립트의 파일 목록에도 추가하세요.

Cloudflare 대시보드의 **Workers & Pages → Create application → Pages →
Import an existing Git repository**에서 다음 값으로 연결합니다.

| 설정 | 값 |
| --- | --- |
| GitHub 저장소 | `lirpa62/NowLoading-Leaderboard` |
| 프로젝트 이름 | `nowloading-leaderboard` |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `node scripts/build.mjs` |
| Build output directory | `dist` |
| Root directory | 저장소 루트 (기본값) |

`wrangler.jsonc`에도 Pages 프로젝트 이름과 출력 경로를 기록합니다.
Git 푸시 자동 배포를 사용할 것이므로 처음부터 **Git integration**으로
만들어야 합니다. Direct Upload로 생성한 프로젝트는 Git 연동 방식으로
전환할 수 없습니다.

`_headers`가 모든 경로에 캐시 재검증과 보안 헤더를 적용합니다.
Pages는 `/submit.html`, `/status.html`을 `/submit`, `/status`로 이동시키므로
확장자가 없는 주소에도 같은 헤더가 적용되도록 구성했습니다.
`404.html`은 없는 파일 요청이 메인 HTML로 응답되는 것을 방지합니다.

`*.workers.dev`는 Workers 주소입니다. 이 프로젝트의 운영 배포는
`nowloading-leaderboard.pages.dev`의 **Pages 프로젝트**를 사용합니다.

### 공용 제출 서버의 도메인 허용

OCI의 `agreeee_leaderboard/server/.env`에 아래 Pages 주소를 허용하도록
반영했습니다. 서버를 재설치할 때도 기존 허용 출처에 Pages 주소를
추가하고 서비스를 재시작합니다. 운영 주소만 허용하며,
해시가 붙는 미리보기 배포 주소는 추가하지 않습니다.

```ini
ALLOWED_ORIGINS=https://agreeee-leaderboard.netlify.app,https://nowloading-leaderboard.netlify.app,https://nowloading-leaderboard.pages.dev
```

```bash
sudo systemctl restart agreeee-server
```

`ALLOWED_ORIGINS`가 이미 설정돼 있다면 다른 기존 출처도 유지하세요.
Turnstile 허용 도메인에도 `nowloading-leaderboard.pages.dev`를 등록해야 합니다.

### Netlify 주소 전환

`https://nowloading-leaderboard.netlify.app`은 Pages 운영 주소로 **301 이동**합니다.
하위 경로와 쿼리도 유지합니다. 리다이렉트는 `netlify.toml`에 정의하고,
`legacy-netlify/`의 최소 파일만 한 번 배포했습니다.

Netlify 사이트의 빌드는 중지했습니다. `netlify.toml`의
`ignore = "exit 0"`도 후속 Git 자동 배포를 건너뛰도록 유지합니다.
리더보드 변경은 GitHub `main`에 푸시하면 Pages에만 자동 반영됩니다.

기존 주소의 리다이렉트 설정을 변경해야 할 때만 Netlify에 로그인한 뒤
아래처럼 빌드 없이 수동 배포합니다.

```bash
npx netlify-cli deploy --site e930ef9b-018d-4778-9f8a-c4c966797c3b --dir legacy-netlify --prod --no-build
```

Netlify의 리다이렉트 응답도 요청 크레딧을 사용하므로 기존 주소가 필요한
동안만 유지합니다.

공식 문서: [Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/),
[_headers 설정](https://developers.cloudflare.com/pages/configuration/headers/),
[Pages 경로 처리](https://developers.cloudflare.com/pages/configuration/serving-pages/).

## 라이선스

이 저장소의 코드는 [MIT 라이선스](LICENSE)를 따릅니다.

Windows 95/98 스타일은 CSS로 직접 구현했고 `favicon.svg`도 직접 그렸습니다.
웹폰트는 jsDelivr의 [둥근모 WOFF](https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_six@1.2/DungGeunMo.woff)를 불러옵니다.
글꼴이 불러와지지 않으면 기존 시스템 폰트로 표시합니다.

게임 저작권은 개발사 べすとまん 에 있으며, 이 리더보드는 팬이 만든
비공식 사이트입니다.
