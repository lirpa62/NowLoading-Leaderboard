/* =========================================================
   끝나지않는NowLoading 리더보드
   ---------------------------------------------------------
   게임 자체가 '로딩이 끝나지 않는' 소재이므로,
   이 페이지에서도 끝나지 않는 로딩을 연출합니다.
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

(() => {
  if(!API_BASE||!globalThis.NowloadingPendingRecords||!$("pendingList"))return;
  const watcher=NowloadingPendingRecords.create({url:`${API_BASE}/api/nowloading/pending`,initialRecords:globalThis.NOWLOADING_RECORDS||[],render:rows=>{
    const list=$("pendingList"),fragment=document.createDocumentFragment();
    for (const row of rows) {
      const li = document.createElement("li");
      li.className = "pending-item";
      li.dataset.recordId=String(row.id);li.dataset.status=row.status;

      const tag = document.createElement("span");
      tag.className = "pending-tag";
      tag.textContent = {queued:"판독 대기",processing:"자동 판독 중",review:"관리자 검토"}[row.status] || "검토 중";

      const name = document.createElement("strong");
      name.textContent = row.streamerName;

      const time = document.createElement("span");
      time.textContent = row.kind==='ending'?'진엔딩 클리어 배지 추가':row.gameTime;

      li.append(tag, name, time);
      fragment.appendChild(li);
    }
    list.replaceChildren(fragment);
    $("sectionPending").hidden=rows.length===0;
  }});
  document.addEventListener('visibilitychange',()=>document.hidden?watcher.pause():watcher.resume());
  window.addEventListener('offline',()=>watcher.pause());window.addEventListener('online',()=>watcher.resume());
  window.addEventListener('focus',()=>watcher.resume());window.addEventListener('pagehide',()=>watcher.pause());
  window.addEventListener('pageshow',event=>{if(event.persisted)watcher.resume();});
  window.addEventListener('records:updated',()=>watcher.setPublished(globalThis.NOWLOADING_RECORDS||[]));
  watcher.start();
})();

/* ── Win95 대화상자 ────────────────────────────────────── */

let dlgResolve = null;

function closeDialog(value) {
  $("dlgOverlay").hidden = true;
  const done = dlgResolve;
  dlgResolve = null;
  if (done) done(value);
}

/**
 * 전작의 '이용약관 동의' 를 오마주한 확인 창.
 * @returns {Promise<boolean>} '동의함' 을 누르면 true
 */
function w95Confirm(message, opts = {}) {
  $("dlgTitle").textContent = opts.title || "확인";
  $("dlgIcon").textContent = opts.icon || "📜";
  $("dlgSymbol").textContent = opts.symbol || "❓";
  $("dlgMsg").textContent = message;
  $("dlgOk").textContent = opts.okLabel || "동의함";
  $("dlgCancel").textContent = opts.cancelLabel || "동의하지 않음";

  $("dlgOverlay").hidden = false;
  $("dlgOk").focus();
  return new Promise((resolve) => {
    dlgResolve = resolve;
  });
}

$("dlgOk").addEventListener("click", () => closeDialog(true));
$("dlgCancel").addEventListener("click", () => closeDialog(false));
$("dlgX").addEventListener("click", () => closeDialog(false));
document.addEventListener("keydown", (e) => {
  if ($("dlgOverlay").hidden) return;
  if (e.key === "Escape") closeDialog(false);
});

/** 아이콘별 확인 문구. 없으면 바로 이동합니다. */
const CONFIRM_TEXT = {
  agreeee:
    "이 아이콘을 실행하면 '이용약관에 동의하고 싶어' 리더보드로 이동합니다.\n\n" +
    "이동에 동의하십니까?\n\n" +
    "(제 1 조에 의거하여 동의하지 않으면 이동할 수 없습니다)",
};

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

  /** 아이콘 실행. 확인 문구가 정해진 아이콘은 먼저 물어봅니다. */
  async function open(icon) {
    if(icon.dataset.window==='speedrun'){window.dispatchEvent(new Event('speedrun:open'));return;}
    const href = icon.getAttribute("href");
    if (!href) return;

    const key = icon.dataset.confirm;
    if (key && CONFIRM_TEXT[key]) {
      const ok = await w95Confirm(CONFIRM_TEXT[key], {
        title: "이용약관에 동의하고 싶어",
      });
      if (!ok) return;
    }
    // 아이콘은 스크립트로 이동하므로 클릭 가로채기에 걸리지 않습니다.
    // 전환이 느릴 때만 보이도록 같은 지연을 둡니다.
    const label = icon
      .querySelector(".desktop-icon-label")
      ?.textContent.replace(/\s+/g, " ")
      .trim();
    const t = setTimeout(() => window.ptShow?.(label || "이동 중…"), 150);
    // 이동이 시작되면 타이머는 자연히 사라집니다.
    void t;
    location.href = href;
  }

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

  /**
   * 기본 배치.
   *
   * 아이콘이 absolute 라 스스로 줄을 서지 않습니다.
   * 95 처럼 세로로 한 줄 세웁니다.
   */
  const ICON_GAP = 88;
  icons.forEach((icon, i) => {
    icon.style.left = "0px";
    icon.style.top = `${i * ICON_GAP}px`;
  });

  // 저장해 둔 위치가 있으면 그것으로 덮어씁니다.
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

    icon.addEventListener("dblclick", () => open(icon));

    // 접근성: 키보드에서는 Enter 한 번으로 실행합니다.
    icon.addEventListener("keydown", (e) => {
      if (e.key === "Enter") open(icon);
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

  /* 좁은 화면용 대체 버튼도 아이콘과 같은 확인 창을 거칩니다.
     (같은 곳으로 가는데 한쪽만 묻는 건 일관성이 없습니다) */
  const fallback = document.getElementById("btnAgreeee");
  if (fallback) {
    fallback.addEventListener("click", async (e) => {
      e.preventDefault();
      const key = fallback.dataset.confirm;
      if (key && CONFIRM_TEXT[key]) {
        const ok = await w95Confirm(CONFIRM_TEXT[key], {
          title: "이용약관에 동의하고 싶어",
        });
        if (!ok) return;
      }
      location.href = fallback.getAttribute("href");
    });
  }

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

    // 바탕에서 시작한 드래그는 창 안 글자까지 긁습니다.
    // 기본 동작을 막아야 선택 사각형만 그려집니다.
    e.preventDefault();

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
    if (!sel.moved) {
      sel.moved = true;
      // preventDefault 이전에 잡힌 선택이 있으면 지웁니다.
      window.getSelection?.()?.removeAllRanges();
    }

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
