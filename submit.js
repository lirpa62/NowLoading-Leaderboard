/* 기록 등록 요청 — 출시 전에는 잠겨 있습니다.
   시계만 동작시켜 작업 표시줄이 살아 있게 합니다. */

function tickClock() {
  const el = document.getElementById("clock");
  if (!el) return;
  const d = new Date();
  const h = d.getHours();
  const ampm = h < 12 ? "오전" : "오후";
  const hh = h % 12 || 12;
  el.textContent = `${ampm} ${hh}:${String(d.getMinutes()).padStart(2, "0")}`;
}
tickClock();
setInterval(tickClock, 20_000);
