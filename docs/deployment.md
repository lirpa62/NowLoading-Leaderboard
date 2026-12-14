# 배포·운영

[프로젝트 소개](../README.md) · [개발 가이드](development.md) · [기록 검증](verification.md)

## Cloudflare Pages

운영 주소: **https://nowloading-leaderboard.pages.dev/**

| 설정 | 값 |
| --- | --- |
| 저장소 | `lirpa62/NowLoading-Leaderboard` |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `node scripts/build.mjs` |
| Build output directory | `dist` |
| Root directory | 저장소 루트 |

GitHub `main`에 푸시하면 Pages가 빌드·배포합니다. [`wrangler.jsonc`](../wrangler.jsonc)에도
프로젝트 이름과 출력 폴더를 기록합니다. 새 프로젝트는 Pages의 Git 연동 방식으로 생성합니다.
운영 배포는 `pages.dev`의 Pages 프로젝트이며, 예전에 생성했던 `workers.dev` 항목과 구분합니다.
`npx wrangler deploy`는 Worker 배포 명령이므로 이 정적 Pages 프로젝트의 빌드 명령으로 사용하지 않습니다.

## Netlify에서 이전한 이유

공개 차트·순위는 정적 파일이고 제출·OCR·검토는 OCI 서버가 처리합니다.
이 구조를 유지하면서 전작 수준의 트래픽과 잦은 기록 발행을 운영하기 위해 프런트엔드를 Pages로 옮겼습니다.
Git 발행·공용 API·기록 DB는 유지했습니다.

호스팅 비용을 비교할 때는 [Netlify 크레딧 안내](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)와
[Pages 한도](https://developers.cloudflare.com/pages/platform/limits/), [정적 요청·Functions 요금](https://developers.cloudflare.com/pages/functions/pricing/)을 확인합니다.

## 공개 경로와 기록 발행 계약

빌드는 `src/`와 `public/`의 명시된 파일을 기존 파일명으로 `dist/` 루트에 내보냅니다.
예를 들어 `src/pages/index.html`은 `/`, `src/styles/index.css`는 `/index.css`,
`src/images/icons/favicon.ico`는 `/favicon.ico`로 제공됩니다.
파비콘·공유 이미지·HTML의 공개 경로와 홈페이지 소유권 확인 태그는 유지합니다.

운영 서버의 발행기는 이 저장소 루트의 **`data.js`와 `records.json`만 갱신**합니다.
둘을 `src/`로 옮기지 않습니다. 파일을 만들고 커밋한 뒤 최신 `main`을 가져와 rebase하고 푸시하므로,
프런트엔드 코드 변경과 기록 발행을 같은 브랜치에서 이어갈 수 있습니다.

승인·취소 변경은 약 30초 간격으로 묶습니다. Git 푸시가 끝나도 사용자에게 바로 등재 완료로 표시하지 않습니다.
서버가 공개 `records.json`의 발행 버전·기록 ID·`badgeUpdateIds`를 확인한 뒤 실제 반영 상태를 안내합니다.
더 빠른 기록이 있는 경우는 최고 기록 유지, 진엔딩을 연결할 본편이 없으면 별도 확인 필요로 구분합니다.

기록 변경이 공개되고 제출 상태에 반영되는 흐름입니다.

```mermaid
flowchart TD
    A["OCI · 승인·수정·등재 취소 확정"] --> B["data.js · records.json 생성"]
    B --> C["GitHub main에 커밋·푸시"]
    C --> D["Pages 빌드<br/>사이트·버전 파일·기록 스냅샷 생성"]
    D --> E["Cloudflare CDN에 공개 배포"]
    E --> F["OCI가 공개 records.json 확인<br/>발행 버전·기록 ID·배지 추가 ID 대조"]
    F --> G["제출 상태 조회에 실제 반영 결과 표시"]
```

`public/_headers`는 모든 경로에 캐시 재검증과 보안 헤더를 적용합니다.
Pages가 `/submit.html`·`/status.html`을 `/submit`·`/status`로 정리하는 경우에도 같은 헤더가 적용됩니다.
`404.html`을 함께 배포해 없는 파일이 메인 페이지로 응답되지 않도록 합니다.

### 화면을 유지하는 기록 갱신

실제 Pages 빌드에서만 공개 기록의 버전 파일과 JSON 스냅샷을 생성합니다.
승인·Git 발행만 완료되고 배포가 끝나지 않은 데이터는 방문자 화면에 미리 반영하지 않습니다.
작은 `record-version.json`은 브라우저에서 15초 캐시하고, 내용 해시를 파일명으로 쓰는
`record-snapshots/*.json`만 1년 `immutable` 캐시를 적용합니다. 이 두 경로는 기본 캐시 헤더를
먼저 제거하고 각각의 정책을 적용하며 검색 색인에서는 제외합니다.

버전 파일은 같은 URL로 조회해 Pages의 CDN·ETag 재검증을 사용합니다. 임의 시간 쿼리나
`no-store`로 캐시를 우회하지 않습니다. 변경이 있을 때만 스냅샷을 가져오고 버전·내용 해시를
검사합니다. 배포 도중 파일이 없거나 서로 맞지 않으면 기존 화면을 유지하고 다음에 재시도합니다.
두 초기 스크립트 사이에 배포가 바뀌는 경우도 초기 기록 해시를 대조해 복구합니다.

- 최초 확인은 5\~15초, 이후 확인은 매번 **30\~60초 사이의 무작위 간격**입니다.
- 숨겨진 탭·오프라인·페이지 이탈에서는 중단하고, 복귀 시에도 확인 시점을 분산합니다.
- 요청은 한 번에 하나만 실행합니다. 실패하면 간격을 늘려 최대 약 5분 후 재시도합니다.
- 기록 메뉴·리그 선택 메뉴·분포 구간 목록·전작 증빙을 읽거나 창을 조절하는 동안에는 새 결과를 보관했다가 반영합니다.
- 검색어·목록과 차트의 스크롤 위치·선택 리그·차트 종류·평균선·창 확대와 최소화를 유지합니다.

화면이 보이고 온라인인 동안에는 아래 흐름을 반복합니다. 숨겨진 탭에서는 중단하며,
다시 화면으로 돌아왔을 때 확인을 재개합니다.

```mermaid
flowchart TD
    A["Cloudflare CDN의<br/>작은 버전 파일 확인"] --> B{"기록 변경?"}
    B -->|아니요| W["30~60초 무작위 대기"]
    W --> A
    B -->|예| C["CDN에서 기록 스냅샷 조회<br/>버전·스키마·내용 해시 검증"]
    C --> D{"검증 성공?"}
    D -->|아니요| R["기존 화면 유지<br/>재시도 간격을 늘려 다시 확인"]
    R --> A
    D -->|예| E{"조작 중?"}
    E -->|예| H["새 결과 보관<br/>메뉴·증빙 확인·창 조절 종료까지 대기"]
    H --> U["목록·차트·통계만 갱신<br/>검색·스크롤·창 상태 유지"]
    E -->|아니요| U
    U --> W
```

추가된 자동 갱신 요청은 **Cloudflare의 정적 파일**에만 보내며 OCI·DB·Pages Functions를
호출하지 않습니다. 계속 보이는 탭 1,000개는 평균 약 22회/초, 10,000개는 약 222회/초의
버전 확인으로 분산됩니다(네트워크 지연을 제외한 계산). 방문자 수가 늘어도 OCI에 이 갱신
트래픽이 더해지지 않습니다. 기존 채널 조회·제출·검토 대기 목록 등 API 요청은 별개입니다.
Pages의 정적 자산은 기본 CDN 캐시로 제공되며 정적 요청은 무료·무제한으로 안내됩니다.
검토 중 목록은 별도로 기존 `/api/nowloading/pending`을 확인합니다. 목록이 있으면 60–90초,
비어 있으면 180–240초 간격을 분산하고 API의 30초 캐시를 유지합니다. 공개 기록 변경·탭 복귀 시에는
마지막 확인으로부터 최소 30초를 두고 재확인합니다. 숨김·오프라인에서는 멈추고 실패 시 간격을 늘립니다.
참고: [Pages 캐시](https://developers.cloudflare.com/pages/configuration/serving-pages/#caching-and-performance) ·
[정적 요청 요금](https://developers.cloudflare.com/pages/functions/pricing/#static-asset-requests)

## 공용 제출 서버

백엔드는 [Agreeee-Leaderboard/server](https://github.com/lirpa62/Agreeee-Leaderboard/tree/main/server)에 있습니다.
설치는 [서버 README](https://github.com/lirpa62/Agreeee-Leaderboard/blob/main/server/README.md)를 따릅니다.
프런트엔드의 API 주소는 `src/pages/*.html`의 `api-base` 메타 정보에 기록합니다.

| 설정 | 용도 |
| --- | --- |
| `NOWLOADING_ENABLED=true` | NowLoading 접수·검토 활성화 |
| `NOWLOADING_REPO_DIR` | 서버가 기록을 발행할 이 저장소의 체크아웃 |
| `NOWLOADING_DATA_JS_PATH` | 체크아웃 루트 `data.js` 경로 |
| `ALLOWED_ORIGINS` | 기존 출처와 Pages 운영 주소 허용 |
| `TURNSTILE_SITE_KEY` / 서버 측 비밀 키 | 위젯과 Siteverify 검증 |
| `DISCORD_WEBHOOK_URL` | 접수·자동 승인·관리자 검토 알림 |

기존 `ALLOWED_ORIGINS`에 운영 주소 `https://nowloading-leaderboard.pages.dev`를 유지합니다.
로컬 개발 출처는 `http://localhost:8765`를 사용하며, 해시가 붙는 Pages 미리보기 주소는 자동으로 허용하지 않습니다.
Turnstile 허용 호스트에도 운영 도메인을 등록합니다. 일반 열람·제출은 공개하고 관리자 페이지는
기존 비밀번호·Turnstile·패스키 MFA로 보호합니다.

서버 설정 변경 후에만 해당 서비스를 재시작합니다.

```bash
sudo systemctl restart agreeee-server
```

프런트엔드 폴더 정리나 README 변경에는 백엔드 설정·DB 변경이 필요하지 않습니다.
NowLoading 전용 쓰기 가능한 배포 키를 사용하며 비밀 키는 서버에 보관합니다.
접수 활성화 여부는 `/api/nowloading/config`, 검토·발행 오류는 관리자 화면에서 확인합니다.

## 이전 Netlify 주소

[`netlify.toml`](../netlify.toml)은 `legacy-netlify/`를 게시하고 모든 경로를 Pages로 보냅니다.
`build.ignore = "exit 0"`으로 기존 Netlify Git 자동 배포를 건너뜁니다.
이후 프런트엔드 푸시는 Pages에 반영합니다.

리다이렉트 설정을 바꿀 때만 기존 사이트에 최소 파일을 수동 배포합니다.

```bash
npx netlify-cli deploy --site e930ef9b-018d-4778-9f8a-c4c966797c3b --dir legacy-netlify --prod --no-build
```

## 검색·공유 표시

- 홈페이지 제목: **로딩게임 리더보드 | 끝나지않는NowLoading**
- 사이트 기본 이름: **끝나지않는NowLoading 리더보드**
- 구조화된 데이터의 대체 이름: `로딩게임 리더보드`, `NowLoading 리더보드`
- 파비콘: 96×96 PNG와 다중 크기 ICO
- 공유 이미지: `/og-image.png`, 1200×630
- 사이트맵: https://nowloading-leaderboard.pages.dev/sitemap.xml
- 리그별 순위: `/hall-of-fame/`, `/balloon-cup/`, `/speedrun/`
- 스트리머별 기록: `/streamers/<채널 ID>/`

Search Console은 `https://nowloading-leaderboard.pages.dev/` URL 접두어 속성을 사용합니다.
소유권 확인 태그는 **`src/pages/index.html`의 `<head>`**에 있습니다. 확인 후에도 삭제하지 않습니다.
사이트맵 제출과 홈페이지 URL 검사의 색인 생성 요청은 연결된 Google 계정에서 진행합니다.
등록·상태·404 페이지는 `noindex`를 유지합니다. 사이트맵에는 홈페이지와 생성된 리그·스트리머 페이지만 포함합니다.
승인 기록을 배포할 때 `scripts/record-pages.mjs`가 본문·순위·시간·증빙 링크와 제목·설명·JSON-LD를 함께 생성합니다.
리그별 평균·최소·최대 시간과 산출 인원·스트리머도 본문·검색 설명·JSON-LD에 반영합니다.
메인 페이지도 초기 HTML에 기록을 담으며, 브라우저가 실행되면 기존 차트·메뉴와 부분 갱신 기능으로 전환합니다.
페이지 생성과 검색 방문에 OCI·DB 요청을 추가하지 않습니다. 시간이 바뀌거나 등재가 취소되면 다음 배포에 반영합니다.
검색결과에 표시되는 문구·순위·시간은 Google의 선택과 재수집 시점에 따라 달라지며 구조화 데이터만으로 보장하지 않습니다.
사이트 이름·파비콘·검색 제목의 갱신은 Google의 재수집·처리를 거칩니다.

네이버 서치어드바이저 소유권 태그도 `src/pages/index.html`에 유지합니다. 네이버 계정에서 소유 확인 후
홈페이지 수집 요청과 사이트맵 제출을 진행하고 URL 검사로 실제 수집 HTML을 확인합니다.
검색 결과의 파란 문서 제목과 그 위의 사이트 출처 이름은 구분합니다. `og:site_name`과 `WebSite` 이름을
사이트 이름으로 제공하지만, `pages.dev` 등 출처 표시와 최종 노출 문구는 네이버가 자동으로 결정합니다.
코드 배포나 소유 확인만으로 즉시 변경되거나 원하는 표시가 보장되지는 않습니다.
참고: [네이버 검색 정보 갱신](https://searchadvisor.naver.com/guide/faq-serpedit) · [URL 검사](https://searchadvisor.naver.com/guide/url-check)

## 배포 점검

1. `node --test tests/*.test.mjs`와 `node scripts/build.mjs`가 성공하는지 확인합니다.
2. Pages의 해당 커밋 빌드가 성공했는지 확인합니다.
3. 메인·등록·상태 페이지와 CSS·JavaScript·배지·파비콘의 응답을 확인합니다.
4. 홈페이지 원본 HTML의 canonical·소유권 태그와 `robots.txt`·`sitemap.xml`을 확인합니다.
5. 기록 발행 시 공개 `records.json`과 제출 상태 조회의 실제 반영 여부를 확인합니다.

참고: [Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/) ·
[헤더](https://developers.cloudflare.com/pages/configuration/headers/) ·
[Pages 파일·경로 처리](https://developers.cloudflare.com/pages/configuration/serving-pages/)
