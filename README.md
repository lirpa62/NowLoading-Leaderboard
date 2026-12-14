# 🏆 끝나지않는NowLoading 스트리머 리더보드

치지직 스트리머들의 **끝나지않는NowLoading** 클리어 기록을 모아 비교하는 비공식 **로딩게임 리더보드**입니다.
게임의 Windows 95/98 화면을 웹으로 옮기고, 클립 자동 판독과 관리자 검토로 기록을 확인합니다.

🔗 **서비스:** [nowloading-leaderboard.pages.dev](https://nowloading-leaderboard.pages.dev/)

[기록 등록 요청](https://nowloading-leaderboard.pages.dev/submit) · [제출 상태 조회](https://nowloading-leaderboard.pages.dev/status) · [전작 리더보드](https://agreeee-leaderboard.netlify.app)

<p align="center">
  <img src="./screenshots/main.png" alt="Windows 95 스타일의 차트·명예의 전당·풍선컵" width="860" />
</p>

## ✨ 주요 기능

- **Windows 95/98 테마:** 각진 베벨, 진행 막대, 바탕화면 아이콘과 작업표시줄을 직접 구현했습니다. 창의 너비 조절·최대화, 풍선컵 최소화·복원과 크게 보기를 지원합니다.
- **기록 비교 차트:** 리그별 ‘기록 비교 / 시간 분포’를 전환합니다. 시간 분포에서는 구간별 인원을 버블 크기·진하기로 확인하고 클릭해 해당 기록을 볼 수 있습니다. 평균선 토글과 평균·최소·최대 통계를 제공하며, 확대 시 ‘한눈에 보기 / 자세히 보기’를 선택할 수 있습니다. 기록을 누르면 해당 차트로 이동합니다.
- **목록을 유지하는 검색:** 검색한 스트리머를 전체 순위에서 강조하고 해당 위치로 이동합니다. 이름 메뉴에서는 채널·클립·다시보기와 전작 기록을 확인합니다.
- **새로고침 없는 기록 갱신:** 실제 배포된 기록의 변경을 확인해 목록·차트·통계만 갱신합니다. 검색·스크롤·창 상태를 유지하고, 메뉴나 증빙을 읽는 동안에는 반영을 잠시 미룹니다. 확인 요청은 Cloudflare 정적 파일로 분산합니다.
- **공유할 수 있는 기록 페이지:** 리그별 순위와 스트리머별 기록을 승인 데이터로 미리 생성합니다. JavaScript 없이도 순위·시간·증빙을 읽을 수 있으며, 각 페이지의 검색 설명과 사이트맵도 함께 생성합니다.
- **기록 등록과 상태 조회:** 이름 검색으로 채널 후보와 팔로워를 확인하고, 클립 미리보기·채널 소유자 대조·입력 검증 후 접수합니다. 접수 번호로 판독·검토·배포 상태를 조회할 수 있습니다.
- **달성 배지:** 로딩·본편·진엔딩 클리어, 풍선 숏컷·노풍선 재도전, 스피드런·최초 달성을 SVG 배지로 표시합니다. 최초 등재 후 24시간 동안 프로필에 `NEW`를 붙입니다.

## 🏁 리그와 등록 기준

**모든 리그는 치지직 팔로워 3,000명 이상**이 대상입니다.

| 리그 | 순위 기준 | 등록 조건과 증빙 |
| --- | --- | --- |
| **명예의 전당** | 게임 결과의 ‘로딩에 쓴 시간’ | 클래식 모드 · 본편 클리어 배지 필수 · 결과 화면과 배지 증빙 |
| **풍선컵** | 게임 결과의 ‘로딩에 쓴 시간’ | 클래식 모드 · 풍선 숏컷 사용 · 로딩 클리어 배지 증빙 |
| **스피드런** | 로딩 미니게임 + 본편 전체 시간, 0.01초 단위 | 세이브 삭제 후 외부 타이머 측정 · 전체 다시보기와 시작·종료 구간 · 관리자 수동 검토 |

명예의 전당·풍선컵은 같은 시간이면 공동 순위이며, **클리어 날짜는 순위에 반영하지 않습니다.**
같은 채널·리그에서는 가장 빠른 승인 기록을 표시하고, 스피드런은 이전 승인 기록보다 짧은 기록만 받습니다.

### 진엔딩 클리어 배지 추가

기존 명예의 전당 승인 기록이 있으면 **시간·날짜·순위를 유지하면서 배지만 추가**할 수 있습니다.
로딩·본편·진엔딩 배지 **3개가 함께 보이는 증빙**을 제출하며, 로딩 시간을 다시 판독하지 않습니다.
이 배지 추가는 캐주얼·클래식 모두 인정합니다. 본편 첫 등록에는 시간·날짜·결과 화면도 필요합니다.

<p>
  <img src="./src/images/badges/badge-loading.svg" alt="로딩 클리어" width="28" />
  <img src="./src/images/badges/badge-balloon.svg" alt="풍선 숏컷·노풍선 재도전" width="28" />
  <img src="./src/images/badges/badge-first-clear.svg" alt="본편 최초 클리어" width="28" />
  <img src="./src/images/badges/badge-clear.svg" alt="본편 클리어" width="28" />
  <img src="./src/images/badges/badge-first-speedrun.svg" alt="스피드런 최초 달성" width="28" />
  <img src="./src/images/badges/badge-speedrun.svg" alt="스피드런 달성" width="28" />
  <img src="./src/images/badges/badge-first-ending.svg" alt="진엔딩 최초 클리어" width="28" />
  <img src="./src/images/badges/badge-ending.svg" alt="진엔딩 클리어" width="28" />
</p>

자세한 측정 규칙과 승인 조건은 [기록 검증 문서](docs/verification.md)를 참고하세요.

## 📝 제출 → 검증 → 등재

```mermaid
flowchart LR
    A[기록 등록 · Turnstile] --> B[채널 · 팔로워 확인]
    B -->|클립| C[시간 · 배지 자동 판독]
    B -->|다시보기 · 스피드런| D[관리자 검토]
    C -->|확인 완료| E[승인]
    C -->|추가 확인 필요| D
    D --> E
    E --> F[Git 발행]
    F --> G[Cloudflare Pages 배포]
```

- 클립은 **FFmpeg·Tesseract·이미지 비교**로 검사합니다. 외부 생성형 AI API를 호출하지 않습니다.
- 노풍선 재도전은 같은 채널의 승인된 풍선컵 기록보다 로딩 시간이 길고, 클립의 시간·본편 클리어 배지가 확인되면 자동 승인합니다. 시간이 같거나 짧아도 접수할 수 있으며 관리자 수동 판정으로 진행합니다.
- 다시보기만 제출한 기록과 스피드런은 관리자가 확인합니다. 판독이 불확실한 클립도 검토 대기로 남깁니다.
- 승인·취소 결과는 약 30초 간격으로 모아 발행합니다. 공개 배포에서 실제 반영을 확인한 뒤 ‘등재 완료’를 안내합니다.
- 자동 등재된 기록도 관리자 사후 확인 결과에 따라 취소할 수 있습니다.

<details>
  <summary>기록 등록 폼 보기</summary>
  <p align="center"><img src="./screenshots/submit.png" alt="리그 선택·스트리머 검색·시간과 증빙을 입력하는 등록 폼" width="520" /></p>
</details>

## 🛠 기술 스택

| 영역 | 구성 |
| --- | --- |
| 프런트엔드 | HTML · CSS · Vanilla JavaScript · 직접 구현한 막대·버블 분포 차트 |
| 디자인 | Windows 95/98 테마 · SVG 배지·메달 · 시스템 글꼴 |
| 제출·검토 서버 | 공용 OCI 서버의 Node.js · Express · SQLite |
| 자동 판독 | FFmpeg · Tesseract · Pillow · NumPy |
| 인증·알림 | Cloudflare Turnstile · 관리자 패스키 MFA · Discord |
| 배포 | GitHub `main` → Cloudflare Pages |

백엔드는 [전작의 공용 제출·검토 서버](https://github.com/lirpa62/Agreeee-Leaderboard/tree/main/server)에서 운영합니다.
게임별 API와 DB를 분리하고, 이 저장소에는 공개 프런트엔드와 발행된 기록만 둡니다.

## 💡 기술적 의사결정

### 공개 리더보드는 정적 파일로 제공

많은 방문자가 보는 차트와 순위는 `data.js`로 그립니다. 채널 조회·제출·검토·OCR은 OCI 서버가 담당합니다.
공개 트래픽과 검토 작업을 분리해 API 장애 중에도 이미 등재된 기록을 볼 수 있고, 기록 변경 이력은 Git에 남습니다.

### Netlify에서 Cloudflare Pages로 이전

전작의 트래픽과 반복 배포 경험을 바탕으로, 무료 이용 범위에서 잦은 기록 갱신과 정적 파일 전송을 운영하기 위해 Cloudflare Pages로 옮겼습니다.
공용 API와 Git 발행 구조를 유지하면서 프런트엔드 호스팅을 바꿨으며, 이전 Netlify 주소는 Pages로 리다이렉트합니다.
자세한 설정은 [배포·운영 문서](docs/deployment.md)에 정리했습니다.

### 소스는 분리하고 공개 주소는 유지

페이지·스타일·스크립트·이미지는 `src/`에서 역할별로 관리합니다.
빌드는 기존 파일명으로 `dist/`에 내보내므로 페이지·파비콘·공유 이미지 URL과 Search Console 설정이 유지됩니다.
서버가 자동 갱신하는 **루트의 `data.js`·`records.json`도 그대로 유지**합니다.

## 🚀 로컬 실행

Node.js 22 이상과 Python 3를 사용합니다. 프런트엔드 빌드에 별도 패키지 설치는 필요하지 않습니다.

```bash
node scripts/build.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

브라우저에서 **http://localhost:8765/** 를 엽니다. 등록 폼은 `/submit.html`, 상태 조회는 `/status.html`입니다.
공용 API의 허용 출처에 맞춰 `localhost:8765`를 사용하고, 소스를 수정하면 다시 빌드합니다.

빌드 검증:

```bash
node --test tests/*.test.mjs
```

## 📁 프로젝트 구조

```text
.
├── src/
│   ├── pages/                 # 메인·등록·조회·404 HTML
│   ├── styles/                # 공통 테마와 페이지별 CSS
│   ├── scripts/               # 차트·검색·제출·창·툴팁 로직
│   └── images/
│       ├── badges/            # 채널·클리어·최초 달성 배지
│       ├── medals/            # 순위 메달
│       ├── guides/            # 결과 시간·배지 증빙 예시
│       ├── icons/             # 파비콘·기본 프로필
│       └── og-image.png       # 공유 미리보기 이미지
├── public/                    # _headers·robots.txt·sitemap.xml
├── data.js                    # 서버가 발행하는 공개 기록
├── records.json               # 실제 배포 반영 확인용 파일
├── scripts/                   # 빌드와 공유 이미지 원본
├── tests/                     # 빌드·공개 경로·시간 분포 회귀 검증
├── docs/                      # 개발·배포·기록 검증 상세 문서
├── screenshots/               # README 화면 예시
├── legacy-netlify/            # 이전 주소의 리다이렉트 페이지
├── wrangler.jsonc             # Pages 프로젝트·출력 경로
├── netlify.toml               # 이전 호스팅 리다이렉트 설정
└── dist/                      # 빌드 결과, Git 제외
```

## 📚 상세 문서

| 문서 | 내용 |
| --- | --- |
| [개발 가이드](docs/development.md) | 소스 역할·로컬 실행·이미지 수정·빌드 검증 |
| [배포·운영](docs/deployment.md) | Pages·공용 API·Git 발행·이전 주소·Search Console |
| [기록 검증](docs/verification.md) | 리그별 증빙·OCR·진엔딩 추가·스피드런·관리자 검토 |
| [공용 서버 문서](https://github.com/lirpa62/Agreeee-Leaderboard/blob/main/server/README.md) | 백엔드 설치·인증·데이터베이스·운영 설정 |

## 📜 라이선스와 크레딧

코드는 [MIT 라이선스](LICENSE)를 따릅니다. 게임은 [끝나지않는NowLoading](https://store.steampowered.com/app/4731230/NowLoading/?l=koreana), 개발은 **べすとまん**입니다.
이 사이트는 팬이 만든 비공식 프로젝트입니다. Windows 95/98 스타일과 SVG 아이콘은 직접 구현했고, 운영체제의 시스템 글꼴을 사용합니다.

전작: [이용약관에 동의하고 싶어 스트리머 리더보드](https://github.com/lirpa62/Agreeee-Leaderboard)
