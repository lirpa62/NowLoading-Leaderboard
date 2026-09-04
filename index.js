/* =========================================================
   끝나지않는NowLoading 리더보드
   ---------------------------------------------------------
   게임 자체가 '로딩이 끝나지 않는' 소재이므로,
   출시 전까지 이 페이지의 로딩도 끝나지 않습니다.
   ========================================================= */

const $ = (id) => document.getElementById(id);

const API_BASE = (() => {
  const meta = document
    .querySelector('meta[name="api-base"]')
    ?.getAttribute("content")
    ?.trim();
  return meta && !meta.startsWith("{{") ? meta.replace(/\/$/, "") : "";
})();

/** 제출 서버는 전작과 공용입니다. 이 값으로 게임을 구분합니다. */
const GAME_ID =
  document.querySelector('meta[name="game-id"]')?.getAttribute("content") ||
  "nowloading";

/* ── 끝나지 않는 로딩 ──────────────────────────────────── */

/**
 * 99% 를 넘지 않습니다. 게임의 소재를 그대로 따릅니다.
 * 진행이 빨라졌다 느려졌다 하는 편이 '진짜 로딩' 처럼 보입니다.
 */
const FILES = [
  "world_00.pak",
  "world_01.pak",
  "chr_hero.dat",
  "chr_enemy_0472.dat",
  "bgm_field.ogg",
  "bgm_battle.ogg",
  "se_menu.wav",
  "font_kr.ttf",
  "shader_cache.bin",
  "texture_atlas_16.dds",
  "texture_atlas_17.dds",
  "script_main.lua",
  "save_migration.tmp",
  "patch_v0.9.1.diff",
  "patch_v0.9.2.diff",
  "verifying_integrity…",
  "recalculating…",
  "almost_there.tmp",
];

let progress = 0;
let fileIndex = 0;

function tickLoading() {
  // 99% 에 가까울수록 느려집니다. 영원히 닿지 않습니다.
  const remaining = 99 - progress;
  const step = Math.max(0.08, remaining * (0.02 + Math.random() * 0.05));
  progress = Math.min(99, progress + step);

  // 가끔 파일 이름을 바꿔 실제로 뭔가 하는 것처럼 보이게 합니다.
  if (Math.random() < 0.35) {
    fileIndex = (fileIndex + 1) % FILES.length;
  }

  const bar = $("progressBar");
  if (bar) bar.style.width = `${progress}%`;
  const pct = $("loadingPct");
  if (pct) pct.textContent = `${progress.toFixed(1)}%`;
  const file = $("loadingFile");
  if (file) file.textContent = FILES[fileIndex];

  // 간격도 들쭉날쭉하게 — 일정하면 가짜처럼 보입니다.
  setTimeout(tickLoading, 400 + Math.random() * 900);
}

tickLoading();

/* ── 시계 (작업 표시줄) ────────────────────────────────── */

function tickClock() {
  const el = $("clock");
  if (!el) return;
  const d = new Date();
  const h = d.getHours();
  const ampm = h < 12 ? "오전" : "오후";
  const hh = h % 12 || 12;
  el.textContent = `${ampm} ${hh}:${String(d.getMinutes()).padStart(2, "0")}`;
}
tickClock();
setInterval(tickClock, 20_000);

/* ── 검토 중인 기록 ────────────────────────────────────── */

/**
 * 제출 서버가 열려 있으면 대기 목록을 가져옵니다.
 * 아직 아무도 제출하지 않았거나 서버가 없으면 조용히 넘어갑니다.
 * (출시 전에는 비어 있는 것이 정상입니다)
 */
async function loadPending() {
  if (!API_BASE) return;
  try {
    const res = await fetch(
      `${API_BASE}/api/submissions/pending?game=${encodeURIComponent(GAME_ID)}`,
    );
    const json = await res.json();
    if (!json.ok || !json.rows?.length) return;

    const list = $("pendingList");
    list.innerHTML = "";
    for (const row of json.rows) {
      const li = document.createElement("li");
      li.className = "pending-item";

      const tag = document.createElement("span");
      tag.className = "pending-tag";
      tag.textContent = "임시";

      const name = document.createElement("strong");
      name.textContent = row.streamer_name;

      const time = document.createElement("span");
      time.textContent = row.game_time;

      li.append(tag, name, time);
      list.appendChild(li);
    }
    $("sectionPending").hidden = false;
  } catch {
    // 서버가 없어도 페이지는 정상 동작해야 합니다.
  }
}

loadPending();

/* ── 바탕화면 아이콘 ───────────────────────────────────── */

/**
 * Win95 의 실제 동작을 따릅니다.
 *  - 한 번 클릭: 선택만 (이동하지 않음)
 *  - 더블클릭:   실행
 *  - 바탕 클릭:  선택 해제
 * 키보드로도 쓸 수 있게 Enter 는 바로 실행합니다.
 */
(function initDesktopIcons() {
  const icons = [...document.querySelectorAll(".desktop-icon")];
  if (!icons.length) return;

  const clear = () => icons.forEach((i) => i.classList.remove("selected"));

  for (const icon of icons) {
    icon.addEventListener("click", (e) => {
      // 한 번 클릭으로 이동하지 않게 막고 선택만 합니다.
      e.preventDefault();
      clear();
      icon.classList.add("selected");
    });

    icon.addEventListener("dblclick", () => {
      const href = icon.getAttribute("href");
      if (href) location.href = href;
    });

    // 접근성: 키보드에서는 Enter 한 번으로 실행합니다.
    icon.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const href = icon.getAttribute("href");
        if (href) location.href = href;
      }
    });
  }

  // 바탕(창 바깥)을 누르면 선택이 풀립니다.
  document.addEventListener("mousedown", (e) => {
    if (!e.target.closest(".desktop-icon")) clear();
  });
})();
