/**
 * Windows 95/98 스타일 페이지 전환 표시
 *
 * 같은 사이트 내 링크를 눌렀을 때, 다음 페이지가 그려지기 전까지
 * "잠시 기다려 주십시오" 창을 띄웁니다.
 *
 * 정적 사이트라 전환이 대개 아주 빠릅니다. 그래서 곧바로 띄우면
 * 오버레이가 번쩍이고 말아 오히려 거슬립니다.
 * DELAY_MS 이상 걸릴 때만 나타나게 해서, 느릴 때만 보이도록 합니다.
 *
 * (전작의 page-transition.js 와 같은 구조이고, 겉모습만 95 로 바꿨습니다)
 */

(function () {
  const DELAY_MS = 150;

  let overlay = null;
  let showTimer = null;

  function injectStyles() {
    if (document.getElementById("page-transition-style")) return;
    const style = document.createElement("style");
    style.id = "page-transition-style";
    style.textContent = `
.pt-overlay {
  position: fixed;
  inset: 0;
  z-index: 20000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.15);
  font-family: "Gulim", "굴림", "Dotum", "돋움", "MS Sans Serif", Tahoma,
    sans-serif;
}
.pt-overlay[hidden] { display: none; }

/* 95 의 각진 3D 베벨 */
.pt-window {
  width: 320px;
  max-width: calc(100vw - 32px);
  background: #c0c0c0;
  border: 2px solid;
  border-color: #fff #000 #000 #fff;
  box-shadow:
    inset 1px 1px 0 #dfdfdf,
    inset -1px -1px 0 #808080,
    3px 3px 10px rgba(0, 0, 0, 0.4);
  padding: 3px;
}

.pt-titlebar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 3px;
  background: linear-gradient(90deg, #000080 0%, #1084d0 100%);
  color: #fff;
  font-size: 12px;
  font-weight: bold;
}

.pt-body {
  padding: 14px 14px 16px;
}

.pt-label {
  margin: 0 0 10px;
  font-size: 12px;
  color: #000;
}

/* 95 의 진행 막대 — 파란 블록이 하나씩 채워집니다. */
.pt-progress {
  height: 18px;
  padding: 2px;
  background: #fff;
  border: 2px solid;
  border-color: #808080 #fff #fff #808080;
  overflow: hidden;
}

.pt-blocks {
  display: flex;
  gap: 2px;
  height: 100%;
  width: 38%;
  animation: pt-slide 1.1s steps(8) infinite;
}

.pt-blocks span {
  flex: 1 1 auto;
  background: #000080;
}

@keyframes pt-slide {
  from { transform: translateX(-105%); }
  to   { transform: translateX(370%); }
}

@media (prefers-reduced-motion: reduce) {
  .pt-blocks { animation-duration: 2.2s; }
}
`;
    document.head.appendChild(style);
  }

  function build() {
    if (overlay) return overlay;
    injectStyles();
    overlay = document.createElement("div");
    overlay.className = "pt-overlay";
    overlay.hidden = true;
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.innerHTML = `
      <div class="pt-window">
        <div class="pt-titlebar"><span>⏳</span><span class="pt-title">이동 중…</span></div>
        <div class="pt-body">
          <p class="pt-label">잠시 기다려 주십시오…</p>
          <div class="pt-progress">
            <div class="pt-blocks">
              <span></span><span></span><span></span><span></span><span></span>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    return overlay;
  }

  function show(title) {
    const el = build();
    if (title) el.querySelector(".pt-title").textContent = title;
    el.hidden = false;
  }

  function hide() {
    clearTimeout(showTimer);
    showTimer = null;
    if (overlay) overlay.hidden = true;
  }

  /** 링크 텍스트에서 창 제목을 뽑아 95 창처럼 보이게 합니다. */
  function titleFor(a) {
    const t = (a.textContent || "").replace(/\s+/g, " ").trim();
    return t ? t.replace(/^[^\w가-힣]+/, "").trim() || "이동 중…" : "이동 중…";
  }

  function isPlainLeftClick(ev) {
    return (
      ev.button === 0 &&
      !ev.metaKey &&
      !ev.ctrlKey &&
      !ev.shiftKey &&
      !ev.altKey &&
      !ev.defaultPrevented
    );
  }

  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[href]");
    if (!a || !isPlainLeftClick(ev)) return;

    // 바탕화면 아이콘은 더블클릭으로만 실행되고, 확인 창을 먼저 띄우는
    // 경우도 있습니다. 여기서 가로채면 안 됩니다.
    if (a.classList.contains("desktop-icon")) return;

    // 새 탭·다운로드·앵커·외부 링크는 페이지가 바뀌지 않으므로 제외합니다.
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download")) return;

    const href = a.getAttribute("href");
    if (!href || href.startsWith("#")) return;

    let url;
    try {
      url = new URL(href, location.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin) return;
    if (!/^https?:$/.test(url.protocol)) return;
    // 같은 문서 내 이동(해시만 다름)이면 표시하지 않습니다.
    if (
      url.pathname === location.pathname &&
      url.search === location.search &&
      url.hash
    ) {
      return;
    }

    // 빠르게 넘어가면 굳이 보여주지 않습니다.
    const title = titleFor(a);
    clearTimeout(showTimer);
    showTimer = setTimeout(() => show(title), DELAY_MS);
  });

  // 뒤로 가기로 돌아왔을 때(bfcache 복원 포함) 오버레이가 남지 않게 합니다.
  window.addEventListener("pageshow", hide);
  window.addEventListener("pagehide", hide);

  /**
   * 바탕화면 아이콘은 스크립트가 location.href 로 직접 이동시킵니다.
   * 클릭 가로채기에 걸리지 않으므로 여기서 알려 주도록 열어 둡니다.
   */
  window.ptShow = show;
})();
