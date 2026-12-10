# 끝나지않는NowLoading 리더보드

[끝나지않는NowLoading](https://store.steampowered.com/app/4731230/NowLoading/?l=koreana)
(개발: べすとまん, 2026년 출시 예정) 의 클리어 기록 리더보드입니다.

[이용약관에 동의하고 싶어 리더보드](https://agreeee-leaderboard.netlify.app)
의 후속작 버전입니다.

## 현재 상태

**게임이 아직 출시되지 않았습니다.** 지금은 뼈대만 올려 두고, 게임의
소재에 맞춰 **로딩이 끝나지 않는 화면**을 보여 줍니다. 진행률은 99% 에
가까워질수록 느려지며 절대 100% 가 되지 않습니다.

출시 후 확정해야 할 것:

- 리그 구성 (명예의 전당 / 스피드런 외에 무엇이 있는지)
- 기록 항목 (전작의 '약관 시간 × 회차 시간' 같은 축이 있는지)
- 팔로워 기준 (전작은 명예의 전당 10,000 / 스피드런 3,000)

캐주얼 모드는 후속작에도 있는 것으로 확인되어, 전작과 마찬가지로
등재하지 않을 예정입니다.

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

OCI 프리티어 인스턴스가 하나뿐이라 서버를 둘 띄울 이유가 없습니다.
전작 서버가 `game` 파라미터로 두 게임을 구분합니다.

```
GET  /api/submissions/pending?game=nowloading
POST /api/submissions            { "game": "nowloading", ... }
```

서버 쪽 설정은 `agreeee_leaderboard/server/README.md` 의
**여러 게임 지원** 절을 참고하세요.

## 구조

```
index.html      리더보드 (로딩 연출 + 차트/명예의 전당/스피드런 뼈대)
submit.html     기록 등록 요청 (출시 전까지 잠김)
status.html     제출 상태 조회 (출시 전까지 잠김)
theme-95.css    Windows 95/98 테마
index.css       레이아웃, 바탕화면 아이콘
index.js        로딩 연출, 검토 중 목록 조회, 아이콘 동작
page-transition.js  페이지 전환 시 95 스타일 로딩 창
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

`data.js` 는 첫 기록이 등록될 때 만들어집니다.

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
첫 기록 등록 전에는 `data.js`가 없어도 빌드되며, 파일이 생기면 함께 배포합니다.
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
향후 제출 폼에 Turnstile을 사용할 때는 Turnstile 허용 도메인에도
`nowloading-leaderboard.pages.dev`를 등록합니다.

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

외부 라이브러리나 웹폰트를 싣지 않는 순수 정적 사이트라 별도의
서드파티 고지가 없습니다. Windows 95/98 스타일은 CSS 로 직접 구현했고,
`favicon.svg` 도 직접 그렸습니다. 폰트는 사용자 시스템에 있는 것만
참조합니다.

게임 저작권은 개발사 べすとまん 에 있으며, 이 리더보드는 팬이 만든
비공식 사이트입니다.
