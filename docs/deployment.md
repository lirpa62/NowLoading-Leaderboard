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

`public/_headers`는 모든 경로에 캐시 재검증과 보안 헤더를 적용합니다.
Pages가 `/submit.html`·`/status.html`을 `/submit`·`/status`로 정리하는 경우에도 같은 헤더가 적용됩니다.
`404.html`을 함께 배포해 없는 파일이 메인 페이지로 응답되지 않도록 합니다.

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

Search Console은 `https://nowloading-leaderboard.pages.dev/` URL 접두어 속성을 사용합니다.
소유권 확인 태그는 **`src/pages/index.html`의 `<head>`**에 있습니다. 확인 후에도 삭제하지 않습니다.
사이트맵 제출과 홈페이지 URL 검사의 색인 생성 요청은 연결된 Google 계정에서 진행합니다.
등록·상태·404 페이지는 `noindex`를 유지하며 사이트맵에는 홈페이지만 포함합니다.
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
