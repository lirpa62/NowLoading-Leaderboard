/* Published records are static assets; dates do not affect ranking. */
(() => {
  const rows=(globalThis.NOWLOADING_RECORDS || []).filter(row=>['record','shortcut'].includes(row.kind)&&Number.isFinite(row.seconds));
  const $=id=>document.getElementById(id);
  function link(url,text) {
    const a=document.createElement('a');
    try {const u=new URL(url);if(u.protocol!=='https:')return document.createTextNode(text);a.href=u.href;}
    catch{return document.createTextNode(text);}
    a.target='_blank';a.rel='noopener noreferrer';a.textContent=text;return a;
  }
  function spoiler() {
    const button=document.createElement('span');button.className='spoiler';button.setAttribute('role','button');button.tabIndex=0;
    button.setAttribute('aria-label','스포일러 보기');button.setAttribute('aria-expanded','false');button.title='클릭하여 스포일러 보기';
    const text=document.createElement('span');text.className='spoiler-text';text.setAttribute('aria-hidden','true');text.textContent='진엔딩';button.append(text);return button;
  }
  function league(kind) {return rows.filter(row=>row.kind===kind).sort((a,b)=>a.seconds-b.seconds||a.id-b.id);}
  function renderList(id,kind) {
    const list=$(id),records=league(kind);
    if(!records.length)return;
    list.replaceChildren();let previous=-1,rank=0;
    records.forEach((row,index)=>{
      if(row.seconds!==previous)rank=index+1;
      previous=row.seconds;
      const li=document.createElement('li');li.className='record-row';
      const summary=document.createElement('div');summary.className='record-summary';
      const name=document.createElement('span');name.className='record-name';name.append(document.createTextNode(`${rank}. `),link(row.channelUrl,row.name));
      if(/^#[a-f0-9]{3}(?:[a-f0-9]{3})?$/i.test(row.color))name.style.color=row.color;
      const time=document.createElement('span');time.textContent=row.gameTime;
      const date=document.createElement('time');date.dateTime=row.clearDate;date.textContent=row.clearDate;
      summary.append(name,time,date);
      const meta=document.createElement('div');meta.className='record-meta';
      if(row.hasClearBadge){const badge=document.createElement('span');badge.textContent='🏅 본편 클리어';meta.append(badge);}
      else if(row.kind==='shortcut'){const badge=document.createElement('span');badge.textContent='🏅 Loading 클리어';meta.append(badge);}
      if(row.hasTrueEndingBadge)meta.append(spoiler());
      if(row.isRetry){const retry=document.createElement('span');retry.textContent='노풍선 재도전';meta.append(retry);}
      if(row.automatic){const automatic=document.createElement('span');automatic.textContent='자동 등재';meta.append(automatic);}
      for(const [field,title] of [['clipUrl','클립'],['badgeClipUrl','배지 클립'],['vodUrl','다시보기']])if(row[field])meta.append(link(row[field],title));
      li.append(summary,meta);list.append(li);
    });
  }
  renderList('rankList','record');renderList('shortcutList','shortcut');
  const select=$('chartLeague');select.disabled=false;
  function chart() {
    const records=league(select.selectedIndex===1?'shortcut':'record');
    $('chartHint').textContent='로딩에 쓴 시간 비교 · 짧을수록 높은 순위';
    const wrap=document.querySelector('.chart-canvas-wrap');
    if(!records.length){const p=document.createElement('p');p.className='chart-placeholder';p.textContent='아직 등록된 기록이 없습니다.';wrap.replaceChildren(p);return;}
    const ns='http://www.w3.org/2000/svg';
    const width=Math.max(280,Math.min(640,wrap.clientWidth-8));
    const labelWidth=Math.min(145,width*.28),barWidth=width-labelWidth-80;
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${width} ${Math.max(120,records.length*34+30)}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','로딩에 쓴 시간 비교');svg.classList.add('record-chart');
    const maximum=Math.max(...records.map(row=>row.seconds));
    records.forEach((row,index)=>{
      const y=25+index*34;
      const name=document.createElementNS(ns,'text');name.setAttribute('x','8');name.setAttribute('y',String(y));name.textContent=row.name.length>7?row.name.slice(0,7)+'…':row.name;name.setAttribute('font-size','12');
      const bar=document.createElementNS(ns,'rect');bar.setAttribute('x',String(labelWidth));bar.setAttribute('y',String(y-13));bar.setAttribute('height','18');bar.setAttribute('width',String(barWidth*row.seconds/maximum));bar.setAttribute('fill',/^#[a-f0-9]{3}(?:[a-f0-9]{3})?$/i.test(row.color)?row.color:'#000080');
      const title=document.createElementNS(ns,'title');title.textContent=`${row.name} · ${row.gameTime}`;bar.append(title);
      const time=document.createElementNS(ns,'text');time.setAttribute('x',String(labelWidth+7+barWidth*row.seconds/maximum));time.setAttribute('y',String(y));time.setAttribute('font-size','12');time.textContent=row.gameTime;
      svg.append(name,bar,time);
    });
    wrap.replaceChildren(svg);
  }
  select.addEventListener('change',chart);chart();
  let resizeFrame;
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(chart);});
})();
