/* 폼이 잠겨 있어도 스포일러 문구는 클릭하거나 키보드로 확인할 수 있습니다. */
(() => {
  function reveal(event) {
    if (!(event.target instanceof Element)) return;
    const spoiler = event.target.closest(".spoiler");
    if (!spoiler) return;
    if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    spoiler.dataset.revealed = "true";
    spoiler.setAttribute("aria-expanded", "true");
    spoiler.setAttribute("aria-label", spoiler.dataset.revealLabel || spoiler.textContent);
    spoiler.removeAttribute("title");
  }
  document.addEventListener("click", reveal);
  document.addEventListener("keydown", reveal);
})();
