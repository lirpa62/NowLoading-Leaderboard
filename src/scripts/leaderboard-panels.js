/* 확대 표시,작업 표시줄 복원 및 두 열의 너비 조절. */
(() => {
  const cup=document.getElementById('sectionShortcut'),wrapper=document.querySelector('.content-wrapper'),chart=document.querySelector('.chart-section');
  if(!cup||!wrapper||!chart)return;
  const $=id=>document.getElementById(id),task=$('cupTask'),minimize=$('minimizeCup'),splitter=$('layoutSplitter');
  const expanded=new Map();let preferredWidth=null,dragging=false;
  const chartDialog=$('chartDialog'),overviewButton=$('chartOverview'),detailButton=$('chartDetail'),viewNotice=$('chartViewNotice');
  // Device identity stays stable when desktop zoom or a narrow window changes CSS pixels.
  // iPadOS may use a Macintosh user agent, so also check its touch capability.
  const mobileDevice=navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  let chartView='overview',layoutFrame;
  const notify=()=>window.dispatchEvent(new CustomEvent('w95:resize'));
  function chartColumns(count) {
    chart.style.setProperty('--chart-overview-columns',count);
    const axes=chart.querySelector('.chart-axes');
    if(!axes)return;
    while(axes.children.length>count)axes.lastElementChild.remove();
    while(axes.children.length<count)axes.append(axes.firstElementChild.cloneNode(true));
  }
  function layoutChart() {
    const list=chart.querySelector('.record-chart'),canvas=chart.querySelector('.chart-canvas-wrap');
    const records=list?[...list.querySelectorAll('.chart-record')]:[];
    viewNotice.hidden=true;
    const expanded=chartDialog.open,wantsOverview=expanded&&chartView==='overview';
    chart.classList.toggle('is-overview',wantsOverview);
    chartColumns(1);
    if(chart.classList.contains('is-distribution')) {
      chart.classList.remove('is-overview');
      overviewButton.setAttribute('aria-pressed','false');detailButton.setAttribute('aria-pressed','false');
      return;
    }
    for(const record of records){record.style.removeProperty('grid-row');record.style.removeProperty('grid-column');}
    let overview=wantsOverview;
    if(wantsOverview&&records.length) {
      const hasHistory=records.some(record=>record.classList.contains('has-record-improvement'));
      const hasCorrection=records.some(record=>record.classList.contains('has-timing-correction'));
      const axes=chart.querySelector('.chart-axes'),styles=getComputedStyle(list),gap=3,minRow=hasCorrection?56:hasHistory?42:24;
      const available=canvas.clientHeight-(axes?.offsetHeight||0)-parseFloat(styles.paddingTop)-parseFloat(styles.paddingBottom);
      const maxColumns=Math.max(1,Math.min(2,Math.floor((list.clientWidth-28+20)/420)));
      const needed=Math.ceil((records.length*(minRow+gap)-gap)/Math.max(1,available));
      const columns=Math.min(maxColumns,Math.max(1,needed)),rows=Math.ceil(records.length/columns);
      const rowHeight=Math.min(hasCorrection?64:hasHistory?48:36,Math.floor((available-(rows-1)*gap)/rows));
      if(rowHeight>=minRow) {
        chartColumns(columns);
        chart.style.setProperty('--chart-overview-rows',rows);
        chart.style.setProperty('--chart-overview-row-height',`${rowHeight}px`);
        records.forEach((record,index)=>{
          record.style.gridColumn=String(Math.floor(index/rows)+1);
          record.style.gridRow=String(index%rows+1);
        });
      }else{
        overview=false;chart.classList.remove('is-overview');
        viewNotice.textContent='현재 화면에는 전체 기록을 읽기 쉬운 크기로 담기 어려워 자세히 보기로 표시합니다.'+(mobileDevice?'':' 한눈에 보려면 브라우저 창 크기를 키우거나 페이지를 축소해 주세요.');
        viewNotice.hidden=false;
      }
    }
    overviewButton.setAttribute('aria-pressed',String(overview));
    detailButton.setAttribute('aria-pressed',String(expanded&&!overview));
    chart.style.setProperty('--chart-scrollbar-width',`${list?list.offsetWidth-list.clientWidth:0}px`);
  }
  function scheduleChartLayout(){cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(layoutChart);}
  overviewButton.addEventListener('click',()=>{chartView='overview';scheduleChartLayout();});
  detailButton.addEventListener('click',()=>{chartView='detail';scheduleChartLayout();});
  window.addEventListener('chart:layout',scheduleChartLayout);
  window.addEventListener('w95:resize',scheduleChartLayout);
  window.addEventListener('resize',scheduleChartLayout);
  window.visualViewport?.addEventListener('resize',scheduleChartLayout);
  document.fonts.ready.then(scheduleChartLayout);
  function wide(){return getComputedStyle(wrapper).gridTemplateColumns.trim().split(/\s+/).length>1;}
  function restore(id,focus=true) {
    const state=expanded.get(id);if(!state)return;
    state.placeholder.replaceWith(state.panel);expanded.delete(id);
    if(state.dialog.open)state.dialog.close();
    if(id==='chart')state.button.textContent='차트 크게 보기';
    else {state.button.setAttribute('aria-label','풍선컵 크게 보기');state.button.dataset.tooltip='풍선컵 크게 보기';}
    wrapper.classList.remove(`${id}-expanded`);if(focus)state.button.focus({preventScroll:true});notify();
  }
  function setup(id,panel,button,dialog,body,close) {
    button.addEventListener('click',()=>{
      if(expanded.has(id)){restore(id);return;}
      const placeholder=document.createComment(`${id} position`);panel.before(placeholder);body.append(panel);
      expanded.set(id,{placeholder,panel,button,dialog});wrapper.classList.add(`${id}-expanded`);
      if(id==='chart'){button.textContent='차트 원래대로';chartView='overview';}else{button.setAttribute('aria-label','풍선컵 원래대로');button.dataset.tooltip='풍선컵 원래대로';}
      dialog.showModal();notify();
    });
    close.addEventListener('click',()=>restore(id));dialog.addEventListener('close',()=>restore(id));
  }
  setup('chart',chart,$('expandChart'),$('chartDialog'),$('chartDialogBody'),$('closeChartDialog'));
  setup('cup',cup,$('expandCup'),$('cupDialog'),$('cupDialogBody'),$('closeCupDialog'));
  minimize.addEventListener('click',()=>{
    restore('cup',false);
    wrapper.style.setProperty('--expanded-chart-height',`${chart.getBoundingClientRect().height+cup.getBoundingClientRect().height+14}px`);
    cup.hidden=true;wrapper.classList.add('cup-minimized');task.hidden=false;task.focus();notify();
  });
  task.addEventListener('click',()=>{cup.hidden=false;wrapper.classList.remove('cup-minimized');task.hidden=true;minimize.focus({preventScroll:true});cup.scrollIntoView({block:'nearest'});notify();});
  function setWidth(value) {
    if(!wide())return;
    const available=wrapper.clientWidth-14,left=Math.max(300,Math.min(value,available-320));preferredWidth=left;
    wrapper.style.setProperty('--chart-column-size',`${left}px`);splitter.style.left=`${left+3}px`;
    splitter.setAttribute('aria-valuemin',String(Math.round(300/available*100)));splitter.setAttribute('aria-valuemax',String(Math.round((available-320)/available*100)));
    splitter.setAttribute('aria-valuenow',String(Math.round(left/available*100)));splitter.setAttribute('aria-valuetext',`차트 ${Math.round(left/available*100)}%, 명예의 전당 ${Math.round((available-left)/available*100)}%`);notify();
  }
  splitter.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();dragging=true;splitter.setPointerCapture(event.pointerId);document.body.classList.add('layout-resizing');});
  splitter.addEventListener('pointermove',event=>{if(dragging)setWidth(event.clientX-wrapper.getBoundingClientRect().left-7);});
  function stop(){dragging=false;document.body.classList.remove('layout-resizing');}
  splitter.addEventListener('pointerup',stop);splitter.addEventListener('pointercancel',stop);splitter.addEventListener('lostpointercapture',stop);window.addEventListener('pagehide',stop);
  splitter.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const available=wrapper.clientWidth-14;setWidth(event.key==='Home'?300:event.key==='End'?available-320:chart.getBoundingClientRect().width+(event.key==='ArrowRight'?20:-20));}});
  new ResizeObserver(()=>{
    if(!wide())return;
    if(preferredWidth!==null){const value=Math.max(300,Math.min(preferredWidth,wrapper.clientWidth-14-320));if(value!==preferredWidth)setWidth(value);}
    const left=chart.getBoundingClientRect().right-wrapper.getBoundingClientRect().left+3;splitter.style.left=`${left}px`;
  }).observe(wrapper);
})();
