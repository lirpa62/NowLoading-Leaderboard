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
| 배포 | agreeee-leaderboard.netlify.app | now-loading.netlify.app |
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

창과 겹치는 좁은 화면(1100px 미만)에서는 숨깁니다.

`data.js` 는 첫 기록이 등록될 때 만들어집니다.
