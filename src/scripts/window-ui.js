/* Windows 95 창: 좌우 너비 조절, 최대화·복원, 제목을 유지하는 그룹 스크롤. */
(() => {
  document.querySelectorAll('.w95-group').forEach(group=>{
    if(group.querySelector(':scope > .w95-group-content'))return;
    const content=document.createElement('div');content.className='w95-group-content';
    const title=group.querySelector(':scope > .w95-group-title');
    content.setAttribute('role','region');content.setAttribute('aria-label',`${title?.textContent || '그룹'} 내용`);
    for(const node of [...group.childNodes])if(node!==title)content.append(node);
    group.append(content);
    new ResizeObserver(()=>{content.tabIndex=content.scrollHeight>content.clientHeight+1?0:-1;}).observe(content);
  });
  document.querySelectorAll('.main-window').forEach(main=>{
    const desktop=main.closest('.desktop'),bar=main.querySelector(':scope > .w95-titlebar');
    if(!desktop||!bar)return;
    const maximize=bar.querySelector('button[title="최대화"]');
    let bounds=null,drag=null,savedScroll=0;
    const minWidth=()=>Math.min(420,innerWidth-16);
    const contentLeft=()=>desktop.getBoundingClientRect().left+parseFloat(getComputedStyle(desktop).paddingLeft);
    function updateHandles(){
      const width=Math.round(main.getBoundingClientRect().width);
      main.querySelectorAll('.window-resize-handle').forEach(handle=>{
        handle.setAttribute('aria-valuemin',String(Math.round(minWidth())));handle.setAttribute('aria-valuemax',String(innerWidth-16));handle.setAttribute('aria-valuenow',String(width));
        handle.tabIndex=main.classList.contains('is-maximized')?-1:0;
      });
    }
    function setBounds(left,width) {
      left=Math.max(8,Math.min(left,innerWidth-minWidth()-8));
      width=Math.max(minWidth(),Math.min(width,innerWidth-left-8));
      bounds={left,width};
      main.style.width=`${width}px`;main.style.maxWidth='none';main.style.marginLeft=`${left-contentLeft()}px`;main.style.marginRight='0';
      updateHandles();window.dispatchEvent(new CustomEvent('w95:resize'));
    }
    function toggleMaximize() {
      const entering=!main.classList.contains('is-maximized');
      if(entering)savedScroll=scrollY;
      main.classList.toggle('is-maximized',entering);document.body.classList.toggle('w95-maximized',entering);
      if(maximize){maximize.textContent=entering?'❐':'□';maximize.title=entering?'이전 크기로 복원':'최대화';maximize.setAttribute('aria-label',maximize.title);maximize.setAttribute('aria-pressed',String(entering));}
      if(!entering){if(bounds)setBounds(bounds.left,bounds.width);requestAnimationFrame(()=>scrollTo({top:savedScroll,behavior:'instant'}));}
      updateHandles();window.dispatchEvent(new CustomEvent('w95:resize'));
    }
    if(maximize){maximize.setAttribute('aria-label','최대화');maximize.setAttribute('aria-pressed','false');maximize.addEventListener('click',toggleMaximize);}
    bar.addEventListener('dblclick',event=>{if(!event.target.closest('button,a'))toggleMaximize();});
    function stopDrag() {
      if(!drag)return;
      if(drag.handle.hasPointerCapture(drag.pointerId))drag.handle.releasePointerCapture(drag.pointerId);
      drag=null;document.body.classList.remove('w95-resizing');
    }
    for(const edge of ['left','right']) {
      const handle=document.createElement('div');handle.className=`window-resize-handle resize-${edge}`;
      handle.setAttribute('role','separator');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-label',`${edge==='left'?'왼쪽':'오른쪽'} 창 너비 조절`);handle.title='드래그하거나 방향키로 창 너비 조절';
      handle.addEventListener('pointerdown',event=>{
        if(event.button!==0||main.classList.contains('is-maximized'))return;
        event.preventDefault();const rect=main.getBoundingClientRect();
        drag={handle,pointerId:event.pointerId,startX:event.clientX,left:rect.left,right:rect.right,width:rect.width};
        handle.setPointerCapture(event.pointerId);document.body.classList.add('w95-resizing');
      });
      handle.addEventListener('pointermove',event=>{
        if(!drag||drag.handle!==handle)return;
        const delta=event.clientX-drag.startX;
        if(edge==='right')setBounds(drag.left,drag.width+delta);
        else{const left=Math.max(8,Math.min(drag.left+delta,drag.right-minWidth()));setBounds(left,drag.right-left);}
      });
      handle.addEventListener('pointerup',stopDrag);handle.addEventListener('pointercancel',stopDrag);handle.addEventListener('lostpointercapture',stopDrag);
      handle.addEventListener('keydown',event=>{
        if(main.classList.contains('is-maximized')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
        event.preventDefault();const rect=main.getBoundingClientRect(),step=event.shiftKey?80:20;
        const change=event.key==='ArrowRight'?step:-step;
        if(edge==='right')setBounds(rect.left,rect.width+change);else{const left=Math.min(rect.left+change,rect.right-minWidth());setBounds(left,rect.right-left);}
      });
      main.append(handle);
    }
    const grip=document.createElement('div');grip.className='window-resize-grip';grip.setAttribute('aria-hidden','true');main.append(grip);updateHandles();
    window.addEventListener('resize',()=>{if(bounds&&!main.classList.contains('is-maximized'))setBounds(bounds.left,bounds.width);updateHandles();});
    window.addEventListener('pagehide',stopDrag);
  });
})();
