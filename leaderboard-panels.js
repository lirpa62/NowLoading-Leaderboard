/* 차트 확대와 풍선컵 창의 크기·작업 표시줄 상태. */
(() => {
  const cup=document.getElementById('sectionShortcut'),wrapper=document.querySelector('.content-wrapper'),chart=document.querySelector('.chart-section');
  if(!cup||!wrapper||!chart)return;
  const task=document.getElementById('cupTask'),minimize=document.getElementById('minimizeCup');
  const dialog=document.getElementById('chartDialog'),dialogBody=document.getElementById('chartDialogBody'),expand=document.getElementById('expandChart');
  let preferredWidth=null,drag=null,placeholder=null;
  function wide(){return getComputedStyle(wrapper).gridTemplateColumns.trim().split(/\s+/).length>1;}
  function setWidth(value) {
    preferredWidth=value;
    if(!wide())return;
    const available=wrapper.clientWidth-14,min=available/2+8,max=available-380;
    if(max<min)return;
    wrapper.style.setProperty('--chart-column-size',`${Math.max(min,Math.min(value,max))}px`);
    window.dispatchEvent(new CustomEvent('w95:resize'));
  }
  function setHeight(value) {
    cup.style.height=`${Math.max(240,Math.min(value,1000))}px`;
    window.dispatchEvent(new CustomEvent('w95:resize'));
  }
  function restoreCup() {
    cup.hidden=false;wrapper.classList.remove('cup-minimized');task.hidden=true;
    minimize.focus({preventScroll:true});cup.scrollIntoView({block:'nearest',behavior:'auto'});
    window.dispatchEvent(new CustomEvent('w95:resize'));
  }
  minimize.addEventListener('click',()=>{
    const height=chart.getBoundingClientRect().height+cup.getBoundingClientRect().height+14;
    wrapper.style.setProperty('--expanded-chart-height',`${height}px`);
    cup.hidden=true;wrapper.classList.add('cup-minimized');task.hidden=false;task.focus();window.dispatchEvent(new CustomEvent('w95:resize'));
  });
  task.addEventListener('click',restoreCup);
  function closeExpanded(){if(dialog.open)dialog.close();}
  expand.addEventListener('click',()=>{
    if(dialog.open){closeExpanded();return;}
    placeholder=document.createComment('chart position');chart.before(placeholder);dialogBody.append(chart);expand.textContent='차트 원래대로';dialog.showModal();window.dispatchEvent(new CustomEvent('w95:resize'));
  });
  document.getElementById('closeChartDialog').addEventListener('click',closeExpanded);
  dialog.addEventListener('close',()=>{
    if(placeholder){placeholder.replaceWith(chart);placeholder=null;}expand.textContent='차트 크게 보기';expand.focus({preventScroll:true});window.dispatchEvent(new CustomEvent('w95:resize'));
  });
  function stopDrag() {
    if(!drag)return;
    const current=drag;drag=null;
    if(current.handle.hasPointerCapture(current.pointerId))current.handle.releasePointerCapture(current.pointerId);
    document.body.classList.remove('cup-resizing');document.body.style.removeProperty('--cup-resize-cursor');
  }
  cup.querySelectorAll('[data-cup-edge]').forEach(handle=>{
    handle.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();const rect=cup.getBoundingClientRect();
      drag={handle,pointerId:event.pointerId,x:event.clientX,y:event.clientY,width:rect.width,height:rect.height,edge:handle.dataset.cupEdge};
      handle.setPointerCapture(event.pointerId);document.body.classList.add('cup-resizing');document.body.style.setProperty('--cup-resize-cursor',drag.edge==='height'?'ns-resize':drag.edge==='width'?'ew-resize':'nwse-resize');
    });
    handle.addEventListener('pointermove',event=>{
      if(!drag||drag.handle!==handle)return;
      if(drag.edge!=='height')setWidth(drag.width+event.clientX-drag.x);
      if(drag.edge!=='width')setHeight(drag.height+event.clientY-drag.y);
    });
    handle.addEventListener('pointerup',stopDrag);handle.addEventListener('pointercancel',stopDrag);handle.addEventListener('lostpointercapture',stopDrag);
    handle.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
      if(handle.dataset.cupEdge==='width'&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();setWidth(cup.getBoundingClientRect().width+(event.key==='ArrowRight'?20:-20));}
      if(handle.dataset.cupEdge==='height'&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();setHeight(cup.getBoundingClientRect().height+(event.key==='ArrowDown'?20:-20));}
    });
  });
  new ResizeObserver(()=>{if(preferredWidth!==null&&wide())setWidth(preferredWidth);}).observe(wrapper);
  window.addEventListener('pagehide',stopDrag);
})();
