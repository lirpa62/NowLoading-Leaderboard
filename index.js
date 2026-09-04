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

  const layer = document.querySelector(".desktop-icons");
  const clear = () => icons.forEach((i) => i.classList.remove("selected"));

  /**
   * 위치 저장 키. 아이콘마다 따로 기억합니다.
   *
   * sessionStorage 라 탭을 닫으면 사라집니다. 다시 오면 늘 제자리에서
   * 시작하는 편이 '처음 켠 바탕화면' 느낌에 맞습니다.
   */
  const posKey = (icon) => `nl-icon-pos:${icon.id}`;

  /** 95 는 아이콘을 격자에 맞춰 정렬했습니다. */
  const GRID = 4;
  const snap = (v) => Math.round(v / GRID) * GRID;

  /**
   * 화면 밖으로 나가지 않게 가둡니다.
   *
   * ⚠ left/top 은 .desktop-icons 레이어 기준입니다. 레이어가 화면
   *   가장자리에서 조금 들어와 있으므로 그만큼 빼야 실제로 화면 안에
   *   머뭅니다. (작업 표시줄 높이도 함께 감안합니다)
   */
  const TASKBAR_H = 32;
  function clamp(left, top, icon) {
    const layerBox = layer.getBoundingClientRect();
    const maxLeft = window.innerWidth - layerBox.left - icon.offsetWidth;
    const maxTop =
      window.innerHeight - layerBox.top - icon.offsetHeight - TASKBAR_H;
    return {
      left: Math.max(0, Math.min(left, Math.max(0, maxLeft))),
      top: Math.max(0, Math.min(top, Math.max(0, maxTop))),
    };
  }

  function place(icon, left, top) {
    const c = clamp(snap(left), snap(top), icon);
    icon.style.left = `${c.left}px`;
    icon.style.top = `${c.top}px`;
    return c;
  }

  // 저장해 둔 위치를 복원합니다.
  for (const icon of icons) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(posKey(icon)) || "null");
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        // 창 크기가 달라졌을 수 있으므로 복원할 때도 가둡니다.
        place(icon, saved.left, saved.top);
      }
    } catch {
      /* 저장값이 깨졌으면 기본 위치를 씁니다. */
    }
  }

  let drag = null;

  for (const icon of icons) {
    icon.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();

      clear();
      icon.classList.add("selected");

      const rect = icon.getBoundingClientRect();
      const parent = layer.getBoundingClientRect();
      drag = {
        icon,
        // 커서와 아이콘 왼쪽 위의 간격을 유지해야 툭 튀지 않습니다.
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        parentX: parent.left,
        parentY: parent.top,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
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

    // 링크라서 기본 이동이 걸립니다. 실행은 더블클릭으로만 합니다.
    icon.addEventListener("click", (e) => e.preventDefault());
  }

  document.addEventListener("mousemove", (e) => {
    if (!drag) return;
    // 몇 px 은 그냥 클릭으로 봅니다. (손떨림으로 드래그가 되면 성가십니다)
    if (
      !drag.moved &&
      Math.abs(e.clientX - drag.startX) < 3 &&
      Math.abs(e.clientY - drag.startY) < 3
    ) {
      return;
    }
    drag.moved = true;
    drag.icon.classList.add("dragging");
    place(
      drag.icon,
      e.clientX - drag.offsetX - drag.parentX,
      e.clientY - drag.offsetY - drag.parentY,
    );
  });

  document.addEventListener("mouseup", () => {
    if (!drag) return;
    if (drag.moved) {
      drag.icon.classList.remove("dragging");
      // 같은 탭에서 페이지를 오갈 때만 자리를 유지합니다.
      try {
        sessionStorage.setItem(
          posKey(drag.icon),
          JSON.stringify({
            left: parseInt(drag.icon.style.left, 10) || 0,
            top: parseInt(drag.icon.style.top, 10) || 0,
          }),
        );
      } catch {
        /* 저장 못 해도 화면에서는 옮겨진 채로 둡니다. */
      }
    }
    drag = null;
  });

  /* ── 바탕 드래그 = 선택 사각형 ──────────────────────────
     Win95 에서 바탕을 끌면 점선 사각형이 그려지고, 그 안에 들어온
     아이콘이 선택됩니다. */
  const marquee = document.createElement("div");
  marquee.className = "marquee";
  marquee.hidden = true;
  document.body.appendChild(marquee);

  let sel = null;

  document.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest(".desktop-icon")) return;

    // 창 안에서 끄는 것은 글자 선택이므로 건드리지 않습니다.
    if (e.target.closest(".w95-window, .w95-taskbar")) {
      clear();
      return;
    }

    clear();
    sel = { x: e.clientX, y: e.clientY, moved: false };
  });

  document.addEventListener("mousemove", (e) => {
    if (!sel) return;
    if (
      !sel.moved &&
      Math.abs(e.clientX - sel.x) < 3 &&
      Math.abs(e.clientY - sel.y) < 3
    ) {
      return;
    }
    sel.moved = true;

    const left = Math.min(sel.x, e.clientX);
    const top = Math.min(sel.y, e.clientY);
    const width = Math.abs(e.clientX - sel.x);
    const height = Math.abs(e.clientY - sel.y);

    marquee.style.left = `${left}px`;
    marquee.style.top = `${top}px`;
    marquee.style.width = `${width}px`;
    marquee.style.height = `${height}px`;
    marquee.hidden = false;

    // 사각형에 닿은 아이콘을 실시간으로 선택합니다.
    for (const icon of icons) {
      const r = icon.getBoundingClientRect();
      const hit =
        r.left < left + width &&
        r.right > left &&
        r.top < top + height &&
        r.bottom > top;
      icon.classList.toggle("selected", hit);
    }
  });

  document.addEventListener("mouseup", () => {
    if (!sel) return;
    marquee.hidden = true;
    sel = null;
  });

  // 창을 줄이면 아이콘이 화면 밖에 남을 수 있어 다시 가둡니다.
  window.addEventListener("resize", () => {
    for (const icon of icons) {
      if (!icon.style.left) continue;
      place(icon, parseInt(icon.style.left, 10), parseInt(icon.style.top, 10));
    }
  });
})();
