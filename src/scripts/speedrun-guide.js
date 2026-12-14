(() => {
  function wireDialog(id,selector,closeId) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    let trigger;
    document.querySelectorAll(selector).forEach(button => {
      button.addEventListener('click', event => {
        event.preventDefault();
        trigger = button;
        dialog.showModal();
        dialog.querySelector('.w95-window-body').scrollTop = 0;
      });
      if(button.getAttribute('role')==='button')button.addEventListener('keydown',event=>{
        if(event.key===' '){event.preventDefault();button.click();}
      });
    });
    document.getElementById(closeId).addEventListener('click', () => dialog.close());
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
  }
  wireDialog('speedrunRulesDialog','[data-speedrun-rules]','closeSpeedrunRules');
  wireDialog('speedrunTimingHelpDialog','[data-speedrun-timing-help]','closeSpeedrunTimingHelp');
})();
