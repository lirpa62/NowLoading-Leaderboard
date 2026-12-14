(() => {
  const dialog = document.getElementById('speedrunRulesDialog');
  if (!dialog) return;
  let trigger;
  document.querySelectorAll('[data-speedrun-rules]').forEach(button => {
    button.addEventListener('click', () => {
      trigger = button;
      dialog.showModal();
      dialog.querySelector('.w95-window-body').scrollTop = 0;
    });
  });
  document.getElementById('closeSpeedrunRules').addEventListener('click', () => dialog.close());
  // Close only when both pointer actions occur on the backdrop, never after dragging content.
  let backdropPress = false;
  const isBackdrop = event => {
    const box = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
  };
  dialog.addEventListener('pointerdown', event => { backdropPress = isBackdrop(event); });
  dialog.addEventListener('click', event => {
    if (backdropPress && isBackdrop(event)) dialog.close();
    backdropPress = false;
  });
  dialog.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
})();
