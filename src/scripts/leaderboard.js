/* 공개 기록: 시간 기준 공동 순위, 프로필과 Windows 95 기록 메뉴. */
(() => {
  let allRows=(globalThis.NOWLOADING_RECORDS || []).filter(row=>['record','shortcut','speedrun'].includes(row.kind)&&Number.isFinite(row.seconds));
  const $=id=>document.getElementById(id);
  const rowSignatures=new WeakMap(),searchRefreshers=[];
  const updates=NowloadingRecordUpdates;
  function refreshStatisticsSummaries(){
    for(const node of document.querySelectorAll('[data-league-statistics]'))node.textContent=updates.statisticsText(updates.statistics(allRows,node.dataset.leagueStatistics));
  }
  const NEW_RECORD_MS=updates.WINDOW_MS,newRecordBadges=new Map();
  let newRecordTimer;
  function recordProfile(row,showNew) {
    const image=avatar(row);
    const listedAt=typeof row.listedAt==='string'?Date.parse(row.listedAt):NaN,now=Date.now(),expires=listedAt+NEW_RECORD_MS;
    if(!showNew||!Number.isFinite(listedAt)||now<listedAt||now>=expires)return image;
    const wrap=document.createElement('span');wrap.className='record-avatar-wrap';
    const badge=document.createElement('span');badge.className='new-record-badge';badge.textContent='NEW';badge.setAttribute('aria-label',updates.progress(row)?'새로 경신된 기록':'새로 등재된 기록');
    wrap.append(image,badge);newRecordBadges.set(badge,expires);return wrap;
  }
  function refreshNewRecordBadges() {
    clearTimeout(newRecordTimer);let next=Infinity;const now=Date.now();
    for(const [badge,expires] of newRecordBadges) {
      if(!badge.isConnected||now>=expires){badge.remove();newRecordBadges.delete(badge);}else next=Math.min(next,expires);
    }
    refreshSpeedrunNotice();
    for(const expires of newRecordBadges.values())next=Math.min(next,expires);
    if(Number.isFinite(next))newRecordTimer=setTimeout(refreshNewRecordBadges,Math.max(1,next-now));
  }
  function refreshSpeedrunNotice() {
    const recent=allRows.filter(row=>row.kind==='speedrun'&&updates.recent(row));
    recent.sort((a,b)=>Number(!!updates.progress(b))-Number(!!updates.progress(a))||Date.parse(b.listedAt)-Date.parse(a.listedAt));
    const row=recent[0];
    for(const id of ['iconSpeedrun','openSpeedrun']) {
      const target=$(id);if(!target)continue;
      const old=target.querySelector('.speedrun-record-notice'),label=row&&updates.label(row);
      if(old&&old.dataset.recordId===String(row?.id)&&old.textContent===label)continue;
      if(old){newRecordBadges.delete(old);old.remove();}
      if(!row)continue;
      const badge=document.createElement('span');badge.className='speedrun-record-notice';badge.dataset.recordId=String(row.id);badge.textContent=label;
      badge.setAttribute('aria-label',label==='NEW RECORD'?'24시간 이내 스피드런 경신':'24시간 이내 새 스피드런 기록');
      target.append(badge);newRecordBadges.set(badge,Date.parse(row.listedAt)+NEW_RECORD_MS);
    }
  }
  function speedrunHistory(row) {
    const change=updates.progress(row);if(!change)return null;
    const line=document.createElement('span');line.className='speedrun-history';
    const previous=document.createElement('span');previous.textContent=`이전 ${updates.format(change.previous.centiseconds)}`;
    const improvement=document.createElement('strong');improvement.textContent=`${updates.format(change.improvement)} 단축`;
    line.append(previous,' · ',improvement);return line;
  }
  function speedrunCorrection(row,compact=false) {
    const text=updates.correction(row);if(!text)return null;
    const note=document.createElement('span');note.className='speedrun-correction-note';note.textContent=compact?'기준 보정':text;
    if(compact){note.dataset.tooltip=text;note.setAttribute('aria-label',text);note.tabIndex=0;}
    return note;
  }
  function improvementNotice(row) {
    if(!updates.progress(row)||!updates.recent(row))return null;
    const badge=document.createElement('span');badge.className='improvement-new-badge';badge.textContent='NEW RECORD';badge.setAttribute('aria-label','새로 경신된 기록');
    newRecordBadges.set(badge,Date.parse(row.listedAt)+NEW_RECORD_MS);return badge;
  }
  const counterPixels={
    '0':['01110','10001','10011','10101','11001','10001','01110'],
    '1':['00100','01100','00100','00100','00100','00100','01110'],
    '2':['01110','10001','00001','00010','00100','01000','11111'],
    '3':['11110','00001','00001','01110','00001','00001','11110'],
    '4':['00010','00110','01010','10010','11111','00010','00010'],
    '5':['11111','10000','10000','11110','00001','00001','11110'],
    '6':['01110','10000','10000','11110','10001','10001','01110'],
    '7':['11111','00001','00010','00100','01000','01000','01000'],
    '8':['01110','10001','10001','01110','10001','10001','01110'],
    '9':['01110','10001','10001','01111','00001','00001','01110'],
    '+':['00000','00100','00100','11111','00100','00100','00000'],
  };
  function pixelCounter(count) {
    const text=count>99?'99+':String(count),width=text.length*6+5,ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('width',width);svg.setAttribute('height',11);svg.setAttribute('viewBox',`0 0 ${width} 11`);svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('focusable','false');
    const path=(fill,d)=>{const item=document.createElementNS(ns,'path');item.setAttribute('fill',fill);item.setAttribute('d',d);svg.append(item);};
    path('#172d25',`M1 0h${width-2}v1h1v9h-1v1H1v-1H0V1h1z`);
    path('#fff3a5',`M1 1h${width-2}v9H1z`);
    path('#fffbe0',`M2 1h${width-4}v1H2z`);
    let pixels='';
    [...text].forEach((digit,index)=>counterPixels[digit].forEach((line,y)=>[...line].forEach((on,x)=>{if(on==='1')pixels+=`M${index*6+x+3} ${y+2}h1v1h-1z`;})));
    path('#173d2c',pixels);return svg;
  }
  function speedrunCount(row) {
    const count=row.speedrunUpdateCount;if(!Number.isSafeInteger(count)||count<1)return null;
    const wrap=document.createElement('span');wrap.className='speedrun-update-badge';wrap.tabIndex=0;wrap.setAttribute('role','img');
    wrap.dataset.tooltip=`스피드런 기록 ${count.toLocaleString('ko-KR')}회 경신`;wrap.setAttribute('aria-label',wrap.dataset.tooltip);
    const image=achievement('badge-speedrun-updates.svg','');image.removeAttribute('data-tooltip');image.setAttribute('aria-hidden','true');
    const number=document.createElement('span');number.className='speedrun-update-count';number.dataset.count=String(count);number.setAttribute('aria-hidden','true');number.append(pixelCounter(count));
    wrap.append(image,number);return wrap;
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNewRecordBadges();});
  window.addEventListener('pageshow',refreshNewRecordBadges);
  function readableColor(value) {
    if(!/^#[a-f0-9]{3}(?:[a-f0-9]{3})?$/i.test(value))return '';
    const hex=value.slice(1),rgb=(hex.length===3?hex.split('').map(c=>c+c).join(''):hex).match(/../g).map(v=>parseInt(v,16));
    const luminance=parts=>parts.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    let adjusted=rgb;while(1.05/(luminance(adjusted)+.05)<4.5)adjusted=adjusted.map(v=>Math.floor(v*.94));
    return '#'+adjusted.map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  function avatar(row) {
    const image=document.createElement('img');image.className='record-avatar';image.src=profile(row.channelImageUrl);image.alt='';image.width=28;image.height=28;image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';image.draggable=false;
    image.addEventListener('error',()=>{image.src='profile-placeholder.svg';},{once:true});return image;
  }
  function achievement(file,label) {
    const badge=document.createElement('img');badge.className='achievement-badge';badge.src=file;badge.alt=label;badge.dataset.tooltip=label;badge.width=22;badge.height=22;return badge;
  }
  let activeMenu=null,menuAnchor=null;
  const apiBase=document.querySelector('meta[name="api-base"]')?.content.replace(/\/$/,'') || 'https://agreeee-api.duckdns.org';
  let legacyIndexPromise,legacyIndexAt=0,legacyVersion=0;
  const legacyRecords=new Map();
  const channelId=row=>row.channelId || /\/([a-f0-9]{32})(?:[/?#]|$)/i.exec(row.channelUrl || '')?.[1]?.toLowerCase();
  async function legacyRequest(path) {
    const response=await fetch(`${apiBase}/api/nowloading/legacy${path}`,{credentials:'omit',signal:AbortSignal.timeout(10000)});
    const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error || '동의게임 기록을 불러오지 못했습니다.');return data;
  }
  function legacyIndex(){
    if(!legacyIndexPromise||Date.now()-legacyIndexAt>60000){legacyIndexAt=Date.now();legacyIndexPromise=legacyRequest('').catch(()=>{legacyIndexPromise=null;return {channels:[]};});}
    return legacyIndexPromise;
  }
  function legacyStanding(record) {
    const aside=document.createElement('aside');aside.className='legacy-ranking';
    const heading=document.createElement('h4'),ranking=record.ranking;heading.textContent=`${ranking?.league || record.label} 순위`;aside.append(heading);
    if(!ranking||!Number.isInteger(ranking.rank)||!ranking.current){const p=document.createElement('p');p.className='hint';p.textContent='이 기록의 순위 정보를 확인할 수 없습니다.';aside.append(p);return aside;}
    const summary=document.createElement('p');summary.className='legacy-place';
    const rank=document.createElement('strong');rank.textContent=`${ranking.rank}위`;
    const total=document.createElement('span');total.className='legacy-place-total';total.textContent=` / 전체 ${ranking.total}명`;summary.append(rank,total);aside.append(summary);
    const metric=document.createElement('p');metric.className='hint';metric.textContent=ranking.metric==='game'?'클리어 회차 시간 기준':'본게임 + 약관 합산 시간 기준';aside.append(metric);
    if(ranking.currentRecord===false){const note=document.createElement('p');note.className='legacy-record-note';note.textContent='현재 최고 기록의 순위입니다.';aside.append(note);}
    const list=document.createElement('ol');list.className='legacy-neighbors';list.setAttribute('aria-label',`${ranking.league} 앞뒤 스트리머`);
    for(const [key,label] of [['previous','바로 앞'],['current','본인'],['next','바로 뒤']]) {
      const person=ranking[key],item=document.createElement('li');item.className='legacy-neighbor';item.dataset.position=key;
      const caption=document.createElement('span');caption.className='legacy-neighbor-label';caption.textContent=label;item.append(caption);
      if(!person){item.classList.add('legacy-neighbor-empty');const text=document.createElement('span');text.textContent=key==='previous'?'첫 번째 기록입니다.':'마지막 기록입니다.';item.append(text);list.append(item);continue;}
      if(key==='current'){item.classList.add('is-self');item.setAttribute('aria-current','true');}
      const line=document.createElement('div');line.className='legacy-neighbor-main';
      const position=document.createElement('span');position.className='legacy-neighbor-rank';position.textContent=`${person.rank}위`;
      const href=safeLink(person.channelUrl),name=document.createElement(href?'a':'span');name.className='legacy-neighbor-name';name.textContent=person.name;name.dataset.tooltip=href?`${person.name} · 채널로 가기`:person.name;
      if(href){name.classList.add('w95-link');name.href=href;name.target='_blank';name.rel='noopener noreferrer';}
      const color=readableColor(person.color);if(color)name.style.color=color;
      const time=document.createElement('span');time.className='legacy-neighbor-time';time.textContent=person.time;
      const clipHref=safeLink(person.clipUrl),clip=document.createElement(clipHref?'a':'button');clip.className='w95-button legacy-neighbor-clip';clip.textContent='클립 보기';
      clip.setAttribute('aria-label',`${person.name} · 이 기록의 클립 보기`);
      if(clipHref){clip.href=clipHref;clip.target='_blank';clip.rel='noopener noreferrer';}
      else{clip.type='button';clip.disabled=true;clip.dataset.tooltip='이 기록에 등록된 클립이 없습니다.';}
      line.append(position,name,time,clip);item.append(line);list.append(item);
    }
    aside.append(list);return aside;
  }
  async function showLegacy(row) {
    closeMenu(true);const version=++legacyVersion,dialog=$('legacyDialog'),body=$('legacyDialogBody'),id=channelId(row);
    $('legacyDialogTitle').textContent=`${row.name} · 동의게임 기록`;body.textContent='이용약관에 동의하고 싶어 기록을 불러오고 있습니다…';dialog.showModal();
    try {
      if(!legacyRecords.has(id)||Date.now()-legacyRecords.get(id).at>60000)legacyRecords.set(id,{at:Date.now(),records:(await legacyRequest('/'+id)).records});
      if(version!==legacyVersion||!dialog.open)return;
      const records=legacyRecords.get(id).records;body.replaceChildren();
      if(!records.length){body.textContent='이 채널의 동의게임 기록이 없습니다.';return;}
      for(const record of records) {
        const card=document.createElement('article');card.className='legacy-record';
        const details=document.createElement('div');details.className='legacy-record-details';
        const heading=document.createElement('h3');heading.textContent=record.label;
        const name=document.createElement('p');name.textContent=`등록 이름: ${record.name}`;
        const time=document.createElement('p');time.textContent=`클리어 회차 시간: ${record.gameTime}`;details.append(heading,name,time);
        if(record.tosTime){const p=document.createElement('p');p.textContent=`약관과 마주한 시간: ${record.tosTime}`;details.append(p);}
        if(record.ranking?.currentRecord===false){const note=document.createElement('p');note.className='legacy-record-note';note.textContent='이전 스피드런 기록';details.append(note);}
        const links=document.createElement('div');links.className='btn-row';
        for(const [key,label] of [['channelUrl','채널'],['clipUrl','클립 보기'],['vodUrl','다시보기']]){
          const href=safeLink(record[key]);if(!href)continue;const a=document.createElement('a');a.className='w95-button';a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;links.append(a);
        }
        details.append(links);card.append(details,legacyStanding(record));body.append(card);
      }
    }catch(error){if(version===legacyVersion&&dialog.open)body.textContent=error.message;}
  }
  $('closeLegacyDialog').addEventListener('click',()=>$('legacyDialog').close());
  $('legacyDialog').addEventListener('close',()=>{legacyVersion++;});
  function safeLink(value) {
    try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
  }
  function profile(value) {
    const href=safeLink(value);
    return href && /(^|\.)pstatic\.net$/i.test(new URL(href).hostname)?href:'profile-placeholder.svg';
  }
  // 스피드런은 정수 1/100초로 비교해 부동소수점 오차 없이 순위·통계를 계산합니다.
  function timeValue(row) {
    return row.kind==='speedrun'?(Number.isInteger(row.centiseconds)?row.centiseconds:Math.round(row.seconds*100)):row.seconds;
  }
  function league(kind) {
    const records=allRows.filter(row=>row.kind===kind).sort((a,b)=>timeValue(a)-timeValue(b)||a.id-b.id);
    let previous=-1,rank=0;
    return records.map((row,index)=>{const value=timeValue(row);if(value!==previous)rank=index+1;previous=value;return {row,rank};});
  }
  function closeMenu(restore=false) {
    const anchor=menuAnchor;anchor?.setAttribute('aria-expanded','false');activeMenu?.remove();activeMenu=null;menuAnchor=null;
    if(restore)anchor?.focus();
  }
  function positionMenu() {
    if(!activeMenu||!menuAnchor)return;
    const rect=menuAnchor.getBoundingClientRect(),width=activeMenu.offsetWidth,height=activeMenu.offsetHeight;
    if(rect.bottom<0||rect.top>innerHeight){closeMenu();return;}
    activeMenu.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-width-8))}px`;
    const top=rect.bottom+height+4<innerHeight-36?rect.bottom+4:rect.top-height-4;
    activeMenu.style.top=`${Math.max(8,Math.min(top,innerHeight-height-42))}px`;
  }
  function openMenu(anchor,row,focus=false) {
    if(menuAnchor===anchor){closeMenu();return;}
    closeMenu();closeLeague();menuAnchor=anchor;
    const menu=document.createElement('div');menu.id='recordMenu';menu.className='w95-menu record-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label',`${row.name} 기록 메뉴`);
    const title=document.createElement('div');title.className='record-menu-title';title.textContent=row.name;menu.append(title);
    const items=[['채널로 가기',row.channelUrl,'↗'],['클립 보기',row.clipUrl||row.badgeClipUrl,'▶']];
    if(row.badgeClipUrl&&row.clipUrl&&row.badgeClipUrl!==row.clipUrl)items.push(['배지 클립 보기',row.badgeClipUrl,'▶']);
    items.push(['다시보기',row.vodUrl,'▣']);
    const endingClips=[...new Set([row.endingClipUrl,row.endingBadgeClipUrl].filter(url=>url&&url!==row.clipUrl&&url!==row.badgeClipUrl))];
    endingClips.forEach((url,i)=>items.push([`진엔딩 클립 보기${i?' '+(i+1):''}`,url,'▶']));
    if(row.endingVodUrl&&row.endingVodUrl!==row.vodUrl)items.push(['진엔딩 다시보기',row.endingVodUrl,'▣']);
    for(const [label,url,icon] of items) {
      const href=safeLink(url),item=document.createElement(href?'a':'button');item.className='record-menu-item';item.setAttribute('role','menuitem');
      const symbol=document.createElement('span');symbol.className='menu-symbol';symbol.setAttribute('aria-hidden','true');symbol.textContent=icon;
      const text=document.createElement('span');text.textContent=label;item.append(symbol,text);
      if(href){item.href=href;item.target='_blank';item.rel='noopener noreferrer';item.addEventListener('click',()=>closeMenu(true));}
      else{item.type='button';item.disabled=true;item.setAttribute('aria-disabled','true');}
      menu.append(item);
    }
    const id=channelId(row);
    if(/^[a-f0-9]{32}$/i.test(id||'')){
      const details=document.createElement('a');details.className='record-menu-item';details.setAttribute('role','menuitem');details.href=`/streamers/${id.toLowerCase()}/`;details.textContent='▤ 스트리머 기록 보기';details.addEventListener('click',()=>closeMenu(true));menu.append(details);
    }
    (anchor.closest('dialog[open]') || document.body).append(menu);activeMenu=menu;anchor.setAttribute('aria-expanded','true');
    positionMenu();
    legacyIndex().then(data=>{
      if(activeMenu!==menu||!(data.channels || []).includes(channelId(row)))return;
      const item=document.createElement('button');item.type='button';item.className='record-menu-item';item.setAttribute('role','menuitem');item.textContent='동의게임 기록보기';item.addEventListener('click',()=>showLegacy(row));menu.append(item);positionMenu();
    });
    const enabled=()=>[...menu.querySelectorAll('[role=menuitem]:not(:disabled)')];
    menu.addEventListener('keydown',event=>{
      const choices=enabled(),index=choices.indexOf(document.activeElement);
      if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
        event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?choices.length-1:(index+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length;choices[next]?.focus();
      }else if(event.key==='Escape'){event.preventDefault();closeMenu(true);}
      else if(event.key==='Tab')closeMenu(true);
    });
    if(focus)enabled()[0]?.focus();
  }
  function setRank(marker,rank) {
    marker.setAttribute('aria-label',`${rank}위`);marker.classList.toggle('is-number',rank>3);
    if(rank<=3){const medal=document.createElement('img');medal.src=`medal-${rank}.svg`;medal.alt='';medal.width=24;medal.height=28;marker.replaceChildren(medal);}
    else marker.textContent=`${rank}.`;
  }
  function identity(row,rank,showNew=false) {
    const wrap=document.createElement('div');wrap.className='record-identity';
    const marker=document.createElement('span');marker.className='rank-mark';setRank(marker,rank);
    const name=document.createElement('button');name.type='button';name.className='record-name';name.setAttribute('aria-haspopup','menu');name.setAttribute('aria-expanded','false');name.setAttribute('aria-controls','recordMenu');name.title=`${row.name} 기록 메뉴`;
    const image=recordProfile(row,showNew);
    const text=document.createElement('span');text.className='record-name-text';text.textContent=row.name;
    if(/^#[a-f0-9]{3}(?:[a-f0-9]{3})?$/i.test(row.color))text.style.color=readableColor(row.color);
    name.append(image,text);name.addEventListener('click',()=>openMenu(name,row));
    name.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();openMenu(name,row,true);}else if(event.key==='Escape')closeMenu(true);});
    const badges=document.createElement('span');badges.className='record-achievements';
    badges.append(achievement('badge-loading.svg','로딩 클리어 배지'));
    if(row.kind==='shortcut') {
      badges.append(achievement('badge-balloon.svg','풍선 숏컷 사용 배지'));
    }else{
      if(row.isRetry)badges.append(achievement('badge-balloon.svg','풍선 숏컷 사용 배지 · 노풍선 재도전'));
      if(row.hasClearBadge){
        if(row.firstClear)badges.append(achievement('badge-first-clear.svg','본편 엔딩 최초 클리어'));
        badges.append(achievement('badge-clear.svg','본편 클리어 배지'));
        if(row.hasSpeedrun){
          if(row.firstSpeedrun)badges.append(achievement('badge-first-speedrun.svg','스피드런 최초 달성'));
          badges.append(achievement('badge-speedrun.svg',`스피드런 달성${row.speedrunTime?' · '+row.speedrunTime:''}`));
          const count=speedrunCount(row);if(count)badges.append(count);
        }
      }
      if(row.hasTrueEndingBadge){
        if(row.firstEnding)badges.append(endingBadge('badge-first-ending.svg','진엔딩 최초 클리어 배지'));
        badges.append(endingBadge());
      }
    }
    wrap.append(marker,name,badges);return wrap;
  }
  function endingBadge(file='badge-ending.svg',label='진엔딩 클리어 배지') {
    const button=document.createElement('button');button.type='button';button.className='ending-badge';
    button.setAttribute('aria-label',`${label} 설명 보기`);button.dataset.tooltip=label;
    const image=achievement(file,label);image.removeAttribute('data-tooltip');image.alt='';image.setAttribute('aria-hidden','true');button.append(image);return button;
  }
  function renderList(id,kind) {
    const list=$(id),records=league(kind);
    const previous=new Map([...list.querySelectorAll('.record-row')].map(item=>[item.dataset.recordId,item]));
    if(!records.length){if(!list.querySelector('.empty-row')){const empty=document.createElement('li');empty.className='empty-row';empty.textContent='등록된 기록이 없습니다.';list.replaceChildren(empty);}return;}
    const kept=new Set();let cursor=list.firstChild;
    for(const {row,rank} of records) {
      const signature=JSON.stringify(row),old=previous.get(String(row.id)),saved=old&&rowSignatures.get(old);
      if(saved?.signature===signature){
        if(saved.rank!==rank){setRank(old.querySelector('.rank-mark'),rank);saved.rank=rank;}
        kept.add(old);if(old!==cursor)list.insertBefore(old,cursor);else cursor=cursor.nextSibling;
        continue;
      }
      const li=document.createElement('li');li.className='record-row';
      li.dataset.recordId=String(row.id);li.dataset.name=row.name;li.tabIndex=0;li.title='이 기록의 차트로 이동';
      li.addEventListener('click',event=>{if(!event.target.closest('button,a,[role=button]'))focusChart(row);});
      li.addEventListener('keydown',event=>{if(event.target===li&&['Enter',' '].includes(event.key)){event.preventDefault();focusChart(row);}});
      const summary=document.createElement('div');summary.className='record-summary';
      const time=document.createElement('span');time.className='record-time';time.textContent=row.gameTime;
      const date=document.createElement('time');date.className='record-date';date.dateTime=row.clearDate;date.textContent=row.clearDate;
      summary.append(identity(row,rank,true),time,date);
      li.append(summary);rowSignatures.set(li,{signature,rank});kept.add(li);list.insertBefore(li,cursor);
      const history=speedrunHistory(row);if(history){const notice=improvementNotice(row);if(notice)history.prepend(notice);li.append(history);}
      const correction=speedrunCorrection(row);if(correction)li.append(correction);
    }
    for(const child of [...list.children])if(!kept.has(child))child.remove();
  }
  renderList('rankList','record');renderList('shortcutList','shortcut');renderList('speedrunList','speedrun');
  refreshStatisticsSummaries();
  refreshNewRecordBadges();
  const normalized=value=>value.normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g,'');
  function searchList(inputId,listId,resultId) {
    const input=$(inputId),list=$(listId);let matches=[],index=0;
    function go() {const row=matches[index];if(row)row.scrollIntoView({block:'nearest',behavior:'auto'});}
    function refresh(scroll=false) {
      const active=matches[index]?.dataset.recordId;
      const query=normalized(input.value),all=[...list.querySelectorAll('.record-row')];
      matches=query?all.filter(row=>normalized(row.dataset.name).includes(query)):[];index=scroll?0:Math.max(0,matches.findIndex(row=>row.dataset.recordId===active));
      all.forEach(row=>row.classList.toggle('is-search-match',matches.includes(row)));
      $(resultId).textContent=query?(matches.length?`${matches.length}명 찾음 · 전체 목록에서 강조합니다. Enter로 다음 결과`:'일치하는 스트리머가 없습니다.'):'';if(scroll)go();
    }
    input.addEventListener('input',()=>refresh(true));searchRefreshers.push(()=>refresh());
    input.addEventListener('keydown',event=>{if(event.key==='Enter'&&matches.length){event.preventDefault();index=(index+1)%matches.length;go();}});
  }
  searchList('hallSearch','rankList','hallSearchResult');searchList('cupSearch','shortcutList','cupSearchResult');searchList('runSearch','speedrunList','runSearchResult');
  const trigger=$('chartLeague'),options=$('chartLeagueOptions'),choices=[...options.querySelectorAll('[role=option]')];
  let selectedKind='record',chartMode='records';
  let distributionState,distributionFrame;
  let averageVisible=false;
  const averageButton=$('toggleChartAverage'),chartSection=document.querySelector('.chart-section');
  function updateAverage() {
    const available=!!chartSection.querySelector('.chart-record,.distribution-bubble')&&!chartSection.querySelector('.distribution-plot.is-compact');
    chartSection.classList.toggle('is-average-visible',available&&averageVisible);
    averageButton.disabled=!available;
    averageButton.setAttribute('aria-pressed',String(available&&averageVisible));
    averageButton.textContent=available&&averageVisible?'평균선 숨기기':'평균선 보기';
    window.dispatchEvent(new CustomEvent('chart:layout'));
  }
  averageButton.addEventListener('click',()=>{averageVisible=!averageVisible;updateAverage();});
  function closeLeague(restore=false){options.hidden=true;trigger.setAttribute('aria-expanded','false');if(restore)trigger.focus();}
  function openLeague(){closeMenu();options.hidden=false;trigger.setAttribute('aria-expanded','true');choices.find(option=>option.dataset.kind===selectedKind)?.focus();}
  const distributionDialog=$('distributionDialog');
  $('closeDistributionDialog').addEventListener('click',()=>distributionDialog.close());
  distributionDialog.addEventListener('close',()=>{if(menuAnchor?.closest('#distributionDialog'))closeMenu();});
  function showBucket(bin,records,format) {
    closeMenu();const list=$('distributionDialogList');list.replaceChildren();
    $('distributionDialogTitle').textContent=`${{record:'명예의 전당',shortcut:'풍선컵',speedrun:'스피드런'}[selectedKind]} · 시간 구간 기록`;
    $('distributionDialogSummary').textContent=`${format(bin.start)} 이상 · ${format(bin.end)} 미만 / ${bin.count}명`;
    for(const index of bin.indices) {
      const {row,rank}=records[index],item=document.createElement('li');item.className='distribution-record';
      const time=document.createElement('strong');time.className='distribution-record-time';time.textContent=format(timeValue(row));
      const compare=document.createElement('button');compare.type='button';compare.className='w95-button';compare.textContent='기록 비교';compare.setAttribute('aria-label',`${row.name} · 기록 비교로 이동`);
      compare.addEventListener('click',()=>{distributionDialog.close();focusChart(row);});
      item.append(identity(row,rank,true),time,compare);list.append(item);
    }
    distributionDialog.showModal();
  }
  function layoutDistribution() {
    const state=distributionState;if(!state?.plot.isConnected)return;
    const {plot,model,buttons,ticks,mean,average,caption,gapLayer}=state,width=plot.clientWidth,height=plot.clientHeight;
    if(!width||!height)return;
    const layout=NowloadingDistribution.layout(model,width,height,{expanded:$('chartDialog').open});
    const compact=layout.points.length!==model.bins.length,wasCompact=plot.classList.contains('is-compact');
    plot.classList.toggle('is-compact',compact);
    const description=compact?'좁은 화면에서는 시간 구간 목록으로 표시합니다.':layout.breaks.length?'가로축: 기록 시간 · 세로는 겹침 방지 · //: 빈 시간 중략':'가로축: 기록 시간 · 세로 위치는 겹침을 피하기 위한 배치입니다.';
    if(caption.textContent!==description){caption.textContent=description;scheduleDistribution();}
    // Keep focused break descriptions connected while the window is resized.
    const gapKey=layout.breaks.map(gap=>`${gap.start}:${gap.end}`).join(',');
    if(state.gapKey!==gapKey) {
      state.gapKey=gapKey;gapLayer.replaceChildren();
      for(const gap of layout.breaks) {
        const band=document.createElement('div');band.className='distribution-gap';
        const marker=document.createElement('span');marker.className='distribution-break';marker.tabIndex=0;
        marker.textContent='//';marker.dataset.tooltip=`${state.format(gap.start)}~${state.format(gap.end)} · 기록이 없는 구간 중략`;
        marker.setAttribute('role','img');marker.setAttribute('aria-label',marker.dataset.tooltip);
        band.append(marker);gapLayer.append(band);
      }
    }
    [...gapLayer.children].forEach((band,index)=>{const gap=layout.breaks[index];band.style.left=`${gap.left}px`;band.style.width=`${gap.right-gap.left}px`;});
    for(const point of layout.points) {
      const button=buttons[point.index];button.style.left=`${point.x}px`;button.style.top=`${point.y}px`;
      button.style.width=button.style.height=`${point.hitRadius*2}px`;button.style.setProperty('--bubble-size',`${point.radius*2}px`);
    }
    const tickCount=Math.max(2,Math.min(5,Math.floor(width/110)+1));
    const stride=Math.ceil((model.end-model.start)/model.step/(tickCount-1))*model.step;
    const tickValues=[model.start];
    for(let value=model.start+stride;value<model.end;value+=stride)tickValues.push(value);
    tickValues.push(model.end);
    const candidates=tickValues.filter(value=>!layout.isOmitted(value));
    const minimumGap=Math.max(...candidates.map(value=>state.format(value).length))*6+16;
    const visibleTicks=[candidates[0]];
    for(const value of candidates.slice(1,-1))if(layout.x(value)-layout.x(visibleTicks.at(-1))>=minimumGap&&layout.x(candidates.at(-1))-layout.x(value)>=minimumGap)visibleTicks.push(value);
    visibleTicks.push(candidates.at(-1));
    ticks.forEach((tick,index)=>{
      tick.hidden=index>=visibleTicks.length;
      if(tick.hidden)return;
      const value=visibleTicks[index];
      tick.style.left=`${layout.x(value)}px`;tick.firstElementChild.textContent=state.format(value);
      tick.classList.toggle('is-first',index===0);tick.classList.toggle('is-last',index===visibleTicks.length-1);
    });
    const meanX=layout.x(average);mean.style.left=`${meanX}px`;
    mean.firstElementChild.textContent=`평균 ${state.format(average)}${layout.isOmitted(average)?' · 중략 구간':''}`;
    mean.firstElementChild.style.transform=`translateX(${meanX<90?'0':meanX>width-90?'-100%':'-50%'})`;
    if(compact!==wasCompact)updateAverage();
  }
  function scheduleDistribution(){cancelAnimationFrame(distributionFrame);distributionFrame=requestAnimationFrame(layoutDistribution);}
  new ResizeObserver(scheduleDistribution).observe($('chartCanvas'));
  window.addEventListener('w95:resize',scheduleDistribution);
  function renderDistribution(wrap,records,values,format,average,units) {
    const model=NowloadingDistribution.group(values,units),maximum=Math.max(...model.bins.map(bin=>bin.count));
    const figure=document.createElement('div');figure.className='distribution-chart';
    const legend=document.createElement('p');legend.className='distribution-legend';
    const stepSeconds=model.step/units;
    const interval=stepSeconds>=3600?`${stepSeconds/3600}시간`:stepSeconds>=60?`${stepSeconds/60}분`:`${stepSeconds}초`;
    const intervalLabel=document.createElement('strong');intervalLabel.textContent=`${interval} 단위`;
    legend.append(intervalLabel,' · 원 크기·진하기 = 인원 · 클릭하여 기록 보기');
    const plot=document.createElement('div');plot.className='distribution-plot';plot.setAttribute('role','group');plot.setAttribute('aria-label',`시간 분포 · ${interval} 구간별 스트리머 수`);
    const gapLayer=document.createElement('div');gapLayer.className='distribution-gaps';plot.append(gapLayer);
    const mean=document.createElement('div');mean.className='distribution-average-line';mean.setAttribute('aria-hidden','true');
    const label=document.createElement('span');label.textContent=`평균 ${format(average)}`;mean.append(label);plot.append(mean);
    const ticks=Array.from({length:5},()=>{const tick=document.createElement('div');tick.className='distribution-tick';tick.setAttribute('aria-hidden','true');tick.append(document.createElement('span'));plot.append(tick);return tick;});
    const buttons=model.bins.map(bin=>{
      const button=document.createElement('button');button.type='button';button.className='distribution-bubble';button.dataset.count=String(bin.count);
      button.dataset.start=String(bin.start);button.dataset.end=String(bin.end);
      button.dataset.tooltip=`${format(bin.start)}~${format(bin.end)} · ${bin.count}명`;
      button.setAttribute('aria-label',`${format(bin.start)} 이상 ${format(bin.end)} 미만 · ${bin.count}명 · 기록 목록 보기`);
      const circle=document.createElement('span');circle.className='distribution-circle';circle.setAttribute('aria-hidden','true');circle.textContent=String(bin.count);
      const opacity=.26+.6*(bin.count-1)/Math.max(3,maximum-1);
      circle.style.backgroundColor=`rgba(0, 0, 128, ${opacity})`;circle.style.color=opacity>=.6?'#fff':'#000040';
      const range=document.createElement('span');range.className='distribution-range';range.textContent=button.dataset.tooltip;
      button.append(circle,range);
      const fresh=bin.indices.map(index=>records[index].row).filter(row=>updates.recent(row));
      if(fresh.length){const badge=document.createElement('span');badge.className='distribution-new-badge';badge.textContent='NEW';badge.setAttribute('aria-label','새 기록 포함');button.append(badge);newRecordBadges.set(badge,Math.max(...fresh.map(row=>Date.parse(row.listedAt)+NEW_RECORD_MS)));}
      button.addEventListener('click',()=>showBucket(bin,records,format));plot.append(button);return button;
    });
    const caption=document.createElement('p');caption.className='distribution-caption';caption.textContent='가로축: 기록 시간 · 세로 위치는 겹침을 피하기 위한 배치입니다.';
    figure.append(legend,plot,caption);wrap.replaceChildren(figure);
    distributionState={plot,model,buttons,ticks,mean,average,format,caption,gapLayer};scheduleDistribution();refreshNewRecordBadges();
  }
  function setChartMode(mode) {
    if(chartMode===mode)return;
    closeMenu();chartMode=mode;chart();
  }
  $('chartRecords').addEventListener('click',()=>setChartMode('records'));
  $('chartDistribution').addEventListener('click',()=>setChartMode('distribution'));
  function chart({animate=true}={}) {
    const records=league(selectedKind),wrap=document.querySelector('.chart-canvas-wrap');
    distributionState=null;if(distributionDialog.open)distributionDialog.close();
    chartSection.classList.toggle('is-distribution',chartMode==='distribution');
    $('chartRecords').setAttribute('aria-pressed',String(chartMode==='records'));
    $('chartDistribution').setAttribute('aria-pressed',String(chartMode==='distribution'));
    const speedrun=selectedKind==='speedrun',units=speedrun?100:1;
    chartSection.classList.toggle('is-speedrun',speedrun);
    const values=records.map(({row})=>timeValue(row));
    const format=value=>{const rounded=Math.round(value),seconds=Math.floor(rounded/units);return `${Math.floor(seconds/3600)}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}${speedrun?'.'+String(rounded%100).padStart(2,'0'):''}`;};
    const leagueLabel=document.createElement('span'),scopeCount=document.createElement('strong');
    leagueLabel.textContent={record:'명예의 전당',shortcut:'풍선컵',speedrun:'스피드런'}[selectedKind];
    scopeCount.className='chart-scope-count w95-in';scopeCount.textContent=`전체 ${values.length}명 기준`;
    $('chartScope').replaceChildren(leagueLabel,' ',scopeCount);
    const stats=updates.statistics(allRows,selectedKind),sum=values.reduce((a,b)=>a+b,0),average=stats?.average??0;
    // 반올림 전 평균을 기준으로 양쪽에서 가장 가까운 기록을 하나씩 고릅니다.
    let lower,upper,exact;
    for(const {row} of records) {
      const relative=timeValue(row)*values.length-sum;
      if(relative===0){exact=row;break;}
      if(relative<0&&(!lower||timeValue(row)>timeValue(lower)))lower=row;
      if(relative>0&&!upper)upper=row;
    }
    function meanComparison(value) {
      const relative=value*values.length-sum;if(relative===0)return '평균과 같은 기록';
      const difference=Math.abs(relative)/values.length/units,precision=speedrun?100:10;
      let duration=speedrun?'0.01초 미만':'1초 미만';
      if(difference>=(speedrun?0.01:1)){const rounded=Math.round(difference*precision),hours=Math.floor(rounded/(3600*precision)),minutes=Math.floor(rounded%(3600*precision)/(60*precision)),seconds=rounded%(60*precision)/precision;
        duration=[hours?`${hours}시간`:'',minutes?`${minutes}분`:'',seconds?`${seconds.toLocaleString('ko-KR',{maximumFractionDigits:speedrun?2:1})}초`:''].filter(Boolean).join(' ');}
      return `평균보다 ${duration} ${relative<0?'빠름':'느림'}`;
    }
    function statistic(id,value,people,compareMean=false) {
      const target=$(id),time=document.createElement('span'),images=document.createElement('span');time.textContent=values.length?format(value):'—';images.className='stat-avatars';
      for(const row of people){const person=document.createElement('button');person.type='button';person.className='stat-person';person.dataset.recordId=String(row.id);person.dataset.tooltip=`${row.name} · ${row.gameTime}${compareMean?' · '+meanComparison(timeValue(row)):''}`;person.setAttribute('aria-label',`${person.dataset.tooltip} · 차트로 이동`);person.append(avatar(row));person.addEventListener('click',()=>focusChart(row));images.append(person);}
      target.replaceChildren(time,images);
    }
    statistic('chartAverage',average,exact?[exact]:[lower,upper].filter(Boolean),true);
    statistic('chartMinimum',stats?.minimum,records.length?[records[0].row]:[]);statistic('chartMaximum',stats?.maximum,records.length?[records.at(-1).row]:[]);
    const chartLabel=speedrun?'클리어 시간 비교':'로딩에 쓴 시간 비교';
    $('chartHint').textContent=chartMode==='distribution'?'시간대별 기록 분포 · 큰 원일수록 많은 스트리머':`${chartLabel} · 짧을수록 높은 순위`;
    if(!records.length){const p=document.createElement('p');p.className='chart-placeholder';p.textContent='아직 등록된 기록이 없습니다.';wrap.replaceChildren(p);updateAverage();return;}
    if(chartMode==='distribution'){renderDistribution(wrap,records,values,format,average,units);updateAverage();return;}
    const list=document.createElement('ol');list.className='record-chart';list.setAttribute('aria-label',chartLabel);
    const maximum=Math.max(...values);
    wrap.style.setProperty('--chart-average-position',`${100*average/maximum}%`);
    const axes=document.createElement('div');axes.className='chart-axes';axes.setAttribute('aria-hidden','true');
    const axis=document.createElement('div');axis.className='chart-axis';
    const axisName=document.createElement('span');axisName.className='chart-axis-name';axisName.textContent='스트리머';
    const axisTrack=document.createElement('div');axisTrack.className='chart-axis-track';
    const averageLabel=document.createElement('span');averageLabel.className='chart-average-label';averageLabel.textContent=`평균 ${format(average)}`;axisTrack.append(averageLabel);
    const axisTime=document.createElement('span');axisTime.className='chart-axis-time';axisTime.textContent='기록';
    axis.append(axisName,axisTrack,axisTime);axes.append(axis);
    for(const {row,rank} of records) {
      const item=document.createElement('li');item.className='chart-record';
      item.dataset.recordId=String(row.id);item.tabIndex=-1;
      const time=document.createElement('span');time.className='chart-time';time.textContent=format(timeValue(row));
      const history=speedrunHistory(row);if(history){const current=document.createElement('strong');current.textContent=time.textContent;const heading=document.createElement('span');heading.className='chart-current-time';heading.append(current);const notice=improvementNotice(row);if(notice)heading.append(notice);time.replaceChildren(heading,history);item.classList.add('has-record-improvement');}
      const correction=speedrunCorrection(row,true);if(correction){time.append(correction);item.classList.add('has-timing-correction');}
      const track=document.createElement('div');track.className='chart-track';track.setAttribute('aria-hidden','true');
      const bar=document.createElement('div');bar.className='chart-bar';bar.style.width=`${100*timeValue(row)/maximum}%`;if(/^#[a-f0-9]{3}(?:[a-f0-9]{3})?$/i.test(row.color))bar.style.backgroundColor=row.color;
      if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        bar.classList.add('is-filling');
        const finish=()=>bar.classList.remove('is-filling');
        bar.addEventListener('animationend',finish,{once:true});bar.addEventListener('animationcancel',finish,{once:true});
      }
      track.append(bar);item.append(identity(row,rank,true),time,track);list.append(item);
    }
    wrap.replaceChildren(axes,list);updateAverage();refreshNewRecordBadges();
  }
  let highlightTimer;
  function focusChart(row) {
    clearTimeout(highlightTimer);
    const needsRender=selectedKind!==row.kind||chartMode!=='records';chartMode='records';
    if(needsRender){selectedKind=row.kind;const option=choices.find(choice=>choice.dataset.kind===selectedKind);$('chartLeagueValue').textContent=option.textContent;choices.forEach(choice=>choice.setAttribute('aria-selected',String(choice===option)));chart();}
    const target=[...document.querySelectorAll('.chart-record')].find(item=>item.dataset.recordId===String(row.id));
    if(!target)return;
    document.querySelectorAll('.chart-record.is-highlighted').forEach(item=>item.classList.remove('is-highlighted'));
    target.classList.add('is-highlighted');target.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});target.focus({preventScroll:true});
    highlightTimer=setTimeout(()=>{target.classList.remove('is-highlighted');if(document.activeElement===target)target.blur();},3000);
  }
  trigger.addEventListener('click',()=>options.hidden?openLeague():closeLeague(true));
  trigger.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();openLeague();}});
  choices.forEach(option=>option.addEventListener('click',()=>{
    const changed=selectedKind!==option.dataset.kind;
    selectedKind=option.dataset.kind;$('chartLeagueValue').textContent=option.textContent;
    choices.forEach(choice=>choice.setAttribute('aria-selected',String(choice===option)));closeLeague(true);if(changed)chart();
  }));
  options.addEventListener('keydown',event=>{
    const index=choices.indexOf(document.activeElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?choices.length-1:(index+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length;choices[next]?.focus();
    }else if(event.key==='Escape'){event.preventDefault();closeLeague(true);}else if(event.key==='Tab')closeLeague(true);
  });
  document.addEventListener('pointerdown',event=>{
    if(activeMenu&&!activeMenu.contains(event.target)&&!menuAnchor?.contains(event.target))closeMenu();
    if(!options.hidden&&!event.target.closest('.league-select'))closeLeague();
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeMenu(true);if(!options.hidden)closeLeague(true);}});
  window.addEventListener('scroll',positionMenu,true);
  window.addEventListener('resize',()=>{closeMenu();closeLeague();});
  window.addEventListener('w95:resize',()=>{closeMenu();closeLeague();});
  function startLiveRecords() {
    if(!globalThis.NowloadingLiveRecords||!/^https?:$/.test(location.protocol))return;
    const containers=['#rankList','#shortcutList','#speedrunList','.record-chart','.main-window > .w95-window-body','#sectionShortcut > .section-body'];
    const notice=document.createElement('div');notice.id='liveRecordNotice';notice.className='record-update-notice w95-out';notice.hidden=true;
    const message=document.createElement('span');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
    const view=document.createElement('button');view.type='button';view.className='w95-button';view.textContent='기록 보기';
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='w95-title-btn';dismiss.textContent='✕';dismiss.setAttribute('aria-label','기록 갱신 알림 닫기');
    notice.append(message,view,dismiss);document.body.append(notice);
    let noticeTimer,noticeRecord,noticeWaiting=false;
    function hideNotice(){notice.hidden=true;noticeWaiting=false;clearTimeout(noticeTimer);}
    dismiss.addEventListener('click',hideNotice);
    view.addEventListener('click',()=>{
      if(!noticeRecord)return;hideNotice();if($('cupDialog').open)$('cupDialog').close();focusChart(noticeRecord);
    });
    function announce(text,row,waiting=false) {
      clearTimeout(noticeTimer);noticeRecord=row;noticeWaiting=waiting;view.hidden=!row;
      ($('chartDialog').open?$('chartDialog'):$('cupDialog').open?$('cupDialog'):document.body).append(notice);
      if(message.textContent!==text)message.textContent=text;notice.hidden=false;
      if(!waiting)noticeTimer=setTimeout(()=>{if(!notice.contains(document.activeElement)&&!notice.matches(':hover'))hideNotice();},9000);
    }
    for(const id of ['chartDialog','cupDialog'])$(id).addEventListener('close',()=>{if($(id).contains(notice))document.body.append(notice);});
    const rowSelector=node=>{
      const item=node?.closest?.('.record-row,.chart-record');if(!item)return null;
      const list=item.closest('.rank-list,.record-chart'),scope=list.id?`#${list.id}`:'.record-chart';
      return `${scope} [data-record-id="${item.dataset.recordId}"]`;
    };
    function positions() {
      const targets=containers.map(selector=>({selector,node:document.querySelector(selector)})).filter(({node})=>node);
      targets.push({selector:null,node:document.scrollingElement});
      return targets.map(({selector,node})=>{
        const top=selector?node.getBoundingClientRect().top:0,bottom=selector?node.getBoundingClientRect().bottom:innerHeight;
        const anchors=[...node.querySelectorAll('.record-row,.chart-record')].filter(item=>{const rect=item.getBoundingClientRect();return rect.height&&rect.bottom>top&&rect.top<bottom;}).slice(0,4).map(item=>({selector:rowSelector(item),y:item.getBoundingClientRect().top}));
        const state={selector,node,top:node.scrollTop,left:node.scrollLeft,anchors,overflowAnchor:node.style.overflowAnchor};node.style.overflowAnchor='none';return state;
      });
    }
    function restorePositions(states) {
      for(const state of states){
        const node=state.selector?document.querySelector(state.selector):document.scrollingElement;if(!node)continue;
        node.scrollTop=state.top;node.scrollLeft=state.left;
        const anchor=state.anchors.find(value=>document.querySelector(value.selector));
        if(anchor)node.scrollTop+=document.querySelector(anchor.selector).getBoundingClientRect().top-anchor.y;
        node.style.overflowAnchor=state.overflowAnchor;
      }
    }
    function focusState() {
      const node=document.activeElement,selector=rowSelector(node),item=selector&&node.closest('.record-row,.chart-record');
      if(item)return {node,selector,child:node===item?'':node.matches('.record-name')?'.record-name':node.matches('.speedrun-update-badge')?'.speedrun-update-badge':node.matches('.ending-badge')?`.ending-badge:nth-of-type(${[...node.parentElement.children].filter(child=>child.tagName==='BUTTON').indexOf(node)+1})`:''};
      if(node?.matches('.stat-person'))return {node,selector:`#${node.parentElement.parentElement.id} .stat-person[data-record-id="${node.dataset.recordId}"]`,child:''};
      return {node};
    }
    function apply(records,version) {
      const before=allRows,{added,changed,removed}=updates.changes(before,records);
      const kinds=['record','shortcut','speedrun'].filter(kind=>JSON.stringify(before.filter(row=>row.kind===kind))!==JSON.stringify(records.filter(row=>row.kind===kind)));
      globalThis.NOWLOADING_LIVE_VERSION=version;
      if(!kinds.length)return;
      const savedPositions=positions(),focused=focusState();
      allRows=records;globalThis.NOWLOADING_RECORDS=records;
      for(const [kind,id] of [['record','rankList'],['shortcut','shortcutList'],['speedrun','speedrunList']])if(kinds.includes(kind))renderList(id,kind);
      for(const refresh of searchRefreshers)refresh();
      if(kinds.includes(selectedKind))chart({animate:false});
      refreshNewRecordBadges();refreshStatisticsSummaries();window.dispatchEvent(new CustomEvent('records:updated'));
      requestAnimationFrame(()=>{
        if(focused.selector&&document.activeElement!==focused.node&&document.activeElement===document.body){
          const item=document.querySelector(focused.selector),target=focused.child?item?.querySelector(focused.child):item;
          target?.focus({preventScroll:true});
        }
        restorePositions(savedPositions);
      });
      const improvements=added.filter(row=>updates.progress(row)).length;
      const parts=[improvements?`스피드런 경신 ${improvements}건`:'',added.length-improvements?`새 기록 ${added.length-improvements}건`:'',changed.length?`기록 수정 ${changed.length}건`:'',removed.length&&!added.length?`목록 변경 ${removed.length}건`:''].filter(Boolean);
      if(parts.length)announce(`${parts.join(' · ')}이 반영되었습니다.`,added[0]||changed[0]);
      else if(noticeWaiting)hideNotice();
    }
    const updater=NowloadingLiveRecords.create({initial:globalThis.NOWLOADING_LIVE_VERSION,initialRecords:allRows,apply,
      canApply:()=>!activeMenu&&options.hidden&&!distributionDialog.open&&!$('legacyDialog').open&&!$('speedrunRulesDialog').open&&!document.body.matches('.layout-resizing,.w95-resizing'),
      deferred:records=>{const {added,changed,removed}=updates.changes(allRows,records);if(added.length||changed.length||removed.length)announce('새 기록이 있습니다. 메뉴를 닫으면 반영됩니다.',null,true);else if(noticeWaiting)hideNotice();}});
    document.addEventListener('visibilitychange',()=>document.hidden?updater.pause():updater.resume());
    window.addEventListener('offline',()=>updater.pause());window.addEventListener('online',()=>updater.resume());
    window.addEventListener('pagehide',()=>updater.pause());window.addEventListener('pageshow',event=>{if(event.persisted)updater.resume();});
    for(const type of ['pointerup','click','keyup','close'])document.addEventListener(type,()=>queueMicrotask(()=>updater.flushPending()),true);
    updater.start();
  }
  chart();
  legacyIndex();
  startLiveRecords();
})();
