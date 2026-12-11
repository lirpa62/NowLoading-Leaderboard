/* 이동·크기 조절이 가능한 스피드런 순위 창. */
(() => {
  const panel=document.getElementById('speedrunWindow');if(!panel)return;
  const bar=document.getElementById('speedrunDrag');let opener,drag;
  function clamp() {
    const r=panel.getBoundingClientRect();
    panel.style.left=`${Math.max(8,Math.min(r.left,innerWidth-r.width-8))}px`;
    panel.style.top=`${Math.max(8,Math.min(r.top,innerHeight-80))}px`;
  }
  function open(event) {
    opener=event?.currentTarget instanceof HTMLElement?event.currentTarget:document.activeElement;
    if(panel.hidden){panel.hidden=false;const r=panel.getBoundingClientRect();panel.style.left=`${Math.max(8,(innerWidth-r.width)/2)}px`;panel.style.top='70px';}
    clamp();bar.focus({preventScroll:true});
  }
  function close(){panel.hidden=true;drag=null;opener?.focus?.({preventScroll:true});}
  window.addEventListener('speedrun:open',open);document.getElementById('openSpeedrun').addEventListener('click',open);
  document.getElementById('closeSpeedrun').addEventListener('click',close);
  bar.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    event.preventDefault();const r=panel.getBoundingClientRect();drag={x:event.clientX,y:event.clientY,left:r.left,top:r.top};bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener('pointermove',event=>{if(!drag)return;panel.style.left=`${drag.left+event.clientX-drag.x}px`;panel.style.top=`${drag.top+event.clientY-drag.y}px`;clamp();});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(type,()=>{drag=null;});
  bar.addEventListener('keydown',event=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(!delta||event.target!==bar)return;event.preventDefault();const r=panel.getBoundingClientRect(),step=event.shiftKey?40:10;
    panel.style.left=`${r.left+delta[0]*step}px`;panel.style.top=`${r.top+delta[1]*step}px`;clamp();
  });
  panel.addEventListener('keydown',event=>{if(event.key==='Escape'&&!document.getElementById('recordMenu')){event.preventDefault();close();}});
  window.addEventListener('resize',()=>{if(!panel.hidden)clamp();});
})();
