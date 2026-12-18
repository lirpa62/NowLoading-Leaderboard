// Static, public record pages. Uses the same reviewed snapshot as the interactive board.
import recordUpdates from '../src/scripts/record-updates.js';
export const SITE='https://nowloading-leaderboard.pages.dev';
export const LEAGUES=[
  {kind:'record',slug:'hall-of-fame',label:'명예의 전당',metric:'로딩에 쓴 시간',rule:'본편 클리어 배지를 확인한 클래식 모드 기록입니다. 로딩에 쓴 시간이 짧은 순으로 순위를 매깁니다.'},
  {kind:'shortcut',slug:'balloon-cup',label:'풍선컵',metric:'로딩에 쓴 시간',rule:'풍선 숏컷을 사용하고 로딩 클리어 배지를 획득한 클래식 모드 기록입니다. 로딩에 쓴 시간이 짧은 순입니다.'},
  {kind:'speedrun',slug:'speedrun',label:'스피드런',metric:'로딩 미니게임 + 본편 클리어 시간',rule:'세이브 삭제 후 새 게임부터 본편 클리어까지 외부 타이머로 측정합니다. 전체 다시보기를 관리자가 확인하며 0.01초 단위로 순위를 매깁니다.'},
];
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const ticks=row=>row.kind==='speedrun'?(Number.isSafeInteger(row.centiseconds)?row.centiseconds:Math.round(row.seconds*100)):Math.round(row.seconds*100);
export function duration(row) {
  return recordUpdates.humanTime(row.kind==='speedrun'?ticks(row):row.seconds,row.kind);
}
const key=row=>/^[a-f0-9]{32}$/i.test(row.channelId||'')?row.channelId.toLowerCase():/^https:\/\/chzzk\.naver\.com\/([a-f0-9]{32})\/?$/i.exec(row.channelUrl||'')?.[1].toLowerCase()||`record-${row.id}`;
const streamerPath=row=>`/streamers/${key(row)}/`;
function https(value) {
  try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
function profile(row) {
  const url=https(row.channelImageUrl);return url&&/(^|\.)pstatic\.net$/i.test(new URL(url).hostname)?url:'/profile-placeholder.svg';
}
function ranked(rows,kind) {
  let previous=-1,rank=0;
  return rows.filter(row=>row.kind===kind).sort((a,b)=>ticks(a)-ticks(b)||a.id-b.id).map((row,index)=>{
    const value=ticks(row);if(value!==previous)rank=index+1;previous=value;return {row,rank};
  });
}
const standing=entry=>`${entry.league.label} ${entry.rank}위`;
const summary=entry=>`${entry.row.name} — ${standing(entry)} · ${entry.league.metric} ${duration(entry.row)}`;
const nav=active=>`<nav class="record-page-nav" aria-label="리더보드 이동"><a class="w95-link" href="/">차트·리더보드</a>${LEAGUES.map(league=>`<a class="w95-link" href="/${league.slug}/"${active===league.kind?' aria-current="page"':''}>${league.label}</a>`).join('')}</nav>`;
function itemList(entries,id,name,description) {
  return {'@type':'ItemList','@id':id,name,...(description?{description}:{}),numberOfItems:entries.length,itemListElement:entries.map((entry,index)=>({'@type':'ListItem',position:index+1,item:{'@type':'WebPage','@id':SITE+streamerPath(entry.row)+`#record-${entry.row.id}`,url:SITE+streamerPath(entry.row)+`#record-${entry.row.id}`,name:summary(entry)}}))};
}
function shell({path,title,heading,description,body,entries=[],active}) {
  const url=SITE+path;
  const structured={'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage','@id':url,url,name:title,description,inLanguage:'ko',isPartOf:{'@id':SITE+'/#website'},about:{'@type':'VideoGame',name:'끝나지않는NowLoading',url:'https://store.steampowered.com/app/4731230/NowLoading/'},mainEntity:{'@id':url+'#records'}},
    itemList(entries,url+'#records',heading,description),
  ]};
  return `<!doctype html>
<html lang="ko"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<meta name="keywords" content="끝나지않는NowLoading, 로딩게임, 로딩게임 리더보드, 스피드런, 동의게임2, 진엔딩, 순위, 치지직">
<link rel="canonical" href="${escape(url)}"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="끝나지않는NowLoading 리더보드"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(url)}"><meta property="og:image" content="${SITE}/og-image.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${SITE}/og-image.png">
<link rel="icon" type="image/x-icon" href="/favicon.ico"><link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png"><link rel="stylesheet" href="/theme-95.css"><link rel="stylesheet" href="/record-pages.css">
<script type="application/ld+json">${json(structured)}</script>
</head><body><main class="w95-window record-page"><div class="w95-titlebar"><span class="w95-titlebar-text">끝나지않는NowLoading · 기록 보기</span><a class="w95-title-btn" href="/" aria-label="리더보드로 돌아가기" data-tooltip="리더보드로 돌아가기">✕</a></div><div class="w95-window-body">
${nav(active)}<h1>${escape(heading)}</h1>${body}
<footer class="record-page-footer" data-nosnippet><p>승인 후 공개된 기록입니다. 클리어 날짜는 순위에 반영하지 않습니다.</p><p>명예의 전당·풍선컵의 로딩 시간과 스피드런의 전체 클리어 시간은 서로 다른 기준입니다.</p><a class="w95-button" href="/">차트·최신 리더보드 보기</a><a class="w95-button" href="/submit">기록 등록 요청</a></footer>
</div></main><script src="/common-ui.js" defer></script><script src="/page-transition.js" defer></script></body></html>\n`;
}
function evidence(row) {
  const links=[['채널로 가기',row.channelUrl],['클립 보기',row.clipUrl],['배지 클립 보기',row.badgeClipUrl],['다시보기',row.vodUrl],['진엔딩 클립 보기',row.endingClipUrl],['진엔딩 배지 클립 보기',row.endingBadgeClipUrl],['진엔딩 다시보기',row.endingVodUrl]];
  const seen=new Set();return links.flatMap(([label,value])=>{const url=https(value);if(!url||seen.has(url))return [];seen.add(url);return [`<a class="w95-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`];}).join('');
}
function badges(row) {
  const list=[['badge-loading.svg','로딩 클리어 배지']];
  if(row.kind==='shortcut'||row.isRetry)list.push(['badge-balloon.svg',row.isRetry?'풍선 숏컷 사용 배지 · 노풍선 재도전':'풍선 숏컷 사용 배지']);
  if(row.firstClear)list.push(['badge-first-clear.svg','본편 엔딩 최초 클리어 배지']);
  if(row.hasClearBadge)list.push(['badge-clear.svg','본편 클리어 배지']);
  if(row.firstSpeedrun)list.push(['badge-first-speedrun.svg','스피드런 최초 달성 배지']);
  if(row.hasSpeedrun||row.kind==='speedrun')list.push(['badge-speedrun.svg','스피드런 달성 배지']);
  if(row.firstEnding)list.push(['badge-first-ending.svg','진엔딩 최초 클리어 배지']);
  if(row.hasTrueEndingBadge)list.push(['badge-ending.svg','진엔딩 클리어 배지']);
  return `<span class="record-page-badges">${list.map(([file,label])=>`<img src="/${file}" width="24" height="24" alt="${label}" data-tooltip="${label}">`).join('')}</span>`;
}
function card(entry,{detail=false}={}) {
  const {row,league,rank}=entry;
  const previous=row.kind==='speedrun'&&row.speedrunPrevious&&row.speedrunPrevious.centiseconds>ticks(row)?`<p class="record-page-improvement">이전 기록 ${escape(duration({...row,centiseconds:row.speedrunPrevious.centiseconds}))} → 현재 ${escape(duration(row))} · <strong>${escape(duration({...row,centiseconds:row.speedrunPrevious.centiseconds-ticks(row)}))} 단축</strong></p>`:'';
  const interval=row.kind==='speedrun'&&Number.isFinite(row.vodStart)&&Number.isFinite(row.vodEnd)?`<p class="record-page-note">다시보기 측정 구간: ${Math.floor(row.vodStart/3600)}:${String(Math.floor(row.vodStart%3600/60)).padStart(2,'0')}:${String(row.vodStart%60).padStart(2,'0')}–${Math.floor(row.vodEnd/3600)}:${String(Math.floor(row.vodEnd%3600/60)).padStart(2,'0')}:${String(row.vodEnd%60).padStart(2,'0')}</p>`:'';
  const correction=recordUpdates.correction(row)?`<p class="record-page-note">${escape(recordUpdates.correction(row))}</p>`:'';
  return `<article class="record-page-card" id="record-${row.id}"><div class="record-page-heading"><img class="record-page-avatar" src="${escape(profile(row))}" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer"><h2>${detail?`<a class="w95-link" href="/${league.slug}/">${league.label}</a> ${rank}위`:`<span class="record-page-rank">${rank}위</span> <a class="w95-link" href="${streamerPath(row)}">${escape(row.name)}</a>`}</h2>${badges(row)}</div>
<p class="record-page-result">${escape(row.name)} — ${escape(standing(entry))} · ${escape(league.metric)} <span class="record-page-duration">${escape(duration(row))}</span></p><dl class="record-page-facts"><div><dt>${league.metric}</dt><dd>${escape(row.gameTime)}</dd></div><div><dt>클리어 날짜</dt><dd><time datetime="${escape(row.clearDate)}">${escape(row.clearDate)}</time></dd></div>${row.kind==='speedrun'&&Number.isSafeInteger(row.speedrunUpdateCount)?`<div><dt>기록 경신</dt><dd>${row.speedrunUpdateCount}회</dd></div>`:''}</dl>${correction}${previous}${interval}<div class="record-page-evidence">${evidence(row)}</div></article>`;
}
function initialRows(entries) {
  if(!entries.length)return '<li class="empty-row">등록된 기록이 없습니다.</li>';
  return entries.map(({row,rank,league})=>`<li class="record-row" data-record-id="${row.id}" data-name="${escape(row.name)}"><div class="record-summary"><div class="record-identity"><span class="rank-mark${rank>3?' is-number':''}" aria-label="${rank}위">${rank<=3?`<img src="medal-${rank}.svg" alt="" width="24" height="28">`:`${rank}.`}</span><a class="record-name" href="${streamerPath(row)}"><img class="record-avatar" src="${escape(profile(row))}" alt="" width="28" height="28" loading="lazy" referrerpolicy="no-referrer"><span class="record-name-text">${escape(row.name)}</span></a></div><span class="record-time" aria-label="${escape(league.metric+' '+duration(row))}">${escape(row.gameTime)}</span><time class="record-date" datetime="${escape(row.clearDate)}">${escape(row.clearDate)}</time></div>${recordUpdates.correction(row)?`<span class="speedrun-correction-note">${escape(recordUpdates.correction(row))}</span>`:''}</li>`).join('\n');
}
function statisticsSection(league,stats) {
  if(!stats)return '';
  const people=rows=>rows.map(row=>`<a class="w95-link" href="${streamerPath(row)}">${escape(row.name)}</a>`).join(' · ');
  return `<section class="record-page-statistics" aria-labelledby="leagueStatisticsTitle"><h2 id="leagueStatisticsTitle">${league.label} 평균·최소·최대 시간</h2><p>${escape(recordUpdates.statisticsText(stats))}</p><dl><div><dt>평균</dt><dd>${escape(recordUpdates.humanTime(stats.average,league.kind))}<span>전체 ${stats.count}명 기준</span></dd></div><div><dt>최소</dt><dd>${escape(recordUpdates.humanTime(stats.minimum,league.kind))}<span>${people(stats.minimumRows)}</span></dd></div><div><dt>최대</dt><dd>${escape(recordUpdates.humanTime(stats.maximum,league.kind))}<span>${people(stats.maximumRows)}</span></dd></div></dl><p class="record-page-note">평균은 ${league.kind==='speedrun'?'0.01초':'초'} 단위로 반올림합니다.</p></section>`;
}
export function recordPages(records,template) {
  if(!Array.isArray(records)||records.some(row=>!row||!Number.isSafeInteger(row.id)||row.id<=0||!LEAGUES.some(league=>league.kind===row.kind)||typeof row.name!=='string'||!row.name.length||!Number.isFinite(row.seconds)||row.seconds<=0||!Number.isSafeInteger(ticks(row))||typeof row.gameTime!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.clearDate)))throw new Error('검색 페이지의 승인 기록 형식을 확인해 주세요.');
  const pages=new Map(),groups=new Map();
  const leagues=LEAGUES.map(league=>({...league,stats:recordUpdates.statistics(records,league.kind),entries:ranked(records,league.kind).map(entry=>({...entry,league}))}));
  for(const league of leagues) {
    const {entries}=league,winner=entries[0];
    for(const entry of entries){const id=key(entry.row);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(entry);}
    const lead=winner?`로딩게임 ${league.label} 1위는 ${winner.row.name}이며, ${league.metric}은 ${duration(winner.row)}입니다.`:`아직 등재된 ${league.label} 기록이 없습니다.`;
    const heading=`로딩게임 ${league.label} 순위`;
    pages.set(`${league.slug}/index.html`,shell({path:`/${league.slug}/`,title:`${heading} | 끝나지않는NowLoading`,heading,description:`로딩게임 ${league.label}. ${recordUpdates.statisticsText(league.stats)}`,active:league.kind,entries,
      body:`<p class="record-page-lead">${escape(lead)}</p>${statisticsSection(league,league.stats)}<p class="record-page-rule">${league.rule} 팔로워 3,000명 이상이 대상입니다. 같은 시간은 공동 순위입니다.</p><ol class="record-page-list" aria-label="${league.label} 순위">${entries.map(entry=>`<li>${card(entry)}</li>`).join('')||'<li class="record-page-empty">첫 기록을 기다리고 있습니다.</li>'}</ol>`}));
  }
  for(const [id,entries] of groups) {
    const name=entries[0].row.name,ordered=[...entries].sort((a,b)=>Number(b.row.kind==='speedrun')-Number(a.row.kind==='speedrun'));
    const description=`${name}의 로딩게임 기록. ${ordered.map(entry=>`${standing(entry)} · ${entry.league.metric} ${duration(entry.row)}`).join('. ')}.`;
    pages.set(`streamers/${id}/index.html`,shell({path:`/streamers/${id}/`,title:`${name} 로딩게임 기록·순위 | 끝나지않는NowLoading`,heading:`${name} 로딩게임 기록`,description,entries,
      body:`<p class="record-page-lead">${escape(description)}</p><div class="record-page-list">${entries.map(entry=>card(entry,{detail:true})).join('')}</div>`}));
  }
  let index=template;
  const description=records.length?`로딩게임 리더보드. ${leagues.filter(league=>league.stats).map(league=>`${league.label} 평균 ${recordUpdates.humanTime(league.stats.average,league.kind)}`).join(', ')}. 리그별 최소·최대 기록과 스트리머 순위를 확인하세요.`:null;
  if(description){
    for(const selector of ['name="description"','property="og:description"','name="twitter:description"'])index=index.replace(new RegExp(`(<meta\\s+${selector}\\s+content=")[^"]*(")`),(_match,open,close)=>open+escape(description)+close);
  }
  index=index.replace('<!-- LEAGUE_STATISTICS -->',leagues.map(league=>`<p class="notice"><a class="w95-link" href="/${league.slug}/">${league.label} 통계</a><br><span data-league-statistics="${league.kind}">${escape(recordUpdates.statisticsText(league.stats))}</span></p>`).join('\n'));
  const initial=leagues[0].stats;
  if(initial)for(const [id,value] of [['chartAverage',initial.average],['chartMinimum',initial.minimum],['chartMaximum',initial.maximum]])index=index.replace(new RegExp(`(<dd id="${id}">)[\\s\\S]*?(<\\/dd>)`),(_match,open,close)=>open+`<span class="chart-stat-time" aria-label="${escape(recordUpdates.humanTime(value,'record'))}">${recordUpdates.clockTime(value,'record')}</span>`+close);
  if(records.length)index=index.replace('<p>아직 등록된 기록이 없습니다.</p>','<p>기록 차트를 준비하고 있습니다.</p>').replace('<p class="dim">첫 기록을 기다리는 중입니다.</p>','<p class="dim">리그별 기록 페이지에서도 순위와 시간을 확인할 수 있습니다.</p>');
  for(const [kind,id] of [['record','rankList'],['shortcut','shortcutList'],['speedrun','speedrunList']]) {
    const expression=new RegExp(`(<ul\\b[^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(<\\/ul>)`);
    if(!expression.test(index))throw new Error(`메인 순위 목록을 확인해 주세요: ${id}`);
    index=index.replace(expression,(_match,open,close)=>open+'\n'+initialRows(leagues.find(league=>league.kind===kind).entries)+'\n'+close);
  }
  index=index.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_match,open,content,close)=>{
    const structured=JSON.parse(content),page=structured['@graph'].find(item=>item['@type']==='CollectionPage');
    if(description)page.description=description;
    page.hasPart=leagues.map(league=>({'@type':'CollectionPage','@id':`${SITE}/${league.slug}/`,url:`${SITE}/${league.slug}/`,name:`로딩게임 ${league.label} 순위`,description:recordUpdates.statisticsText(league.stats)}));
    page.mainEntity=leagues.map(league=>itemList(league.entries,`${SITE}/#${league.kind}-records`,league.label,recordUpdates.statisticsText(league.stats)));
    return open+json(structured)+close;
  });
  pages.set('index.html',index);
  const urls=['/',...LEAGUES.map(league=>`/${league.slug}/`),...[...groups.keys()].sort().map(id=>`/streamers/${id}/`)];
  pages.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(path=>`  <url><loc>${escape(SITE+path)}</loc></url>`).join('\n')}\n</urlset>\n`);
  return pages;
}
