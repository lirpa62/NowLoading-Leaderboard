import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {recordPages,duration,SITE} from '../scripts/record-pages.mjs';

const template=await readFile(new URL('../src/pages/index.html',import.meta.url),'utf8');
const channel='a'.repeat(32),other='b'.repeat(32);
const record=(patch={})=>({id:1,name:'표본',channelId:channel,channelUrl:'https://chzzk.naver.com/'+channel,kind:'record',seconds:5093,gameTime:'1:24:53',clearDate:'2026-12-11',...patch});
const structured=html=>JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
test('corrected speedruns show their notice in static lists and profiles; a new personal best omits it',()=>{
 const row=record({kind:'speedrun',seconds:2145.54,centiseconds:214554,gameTime:'0:35:45.54',speedrunTimingCorrection:true});
 const pages=recordPages([row],template);
 for(const path of ['index.html','speedrun/index.html',`streamers/${channel}/index.html`])assert.match(pages.get(path),/측정 기준 통일에 따른 보정/);
 const next={...row,id:2,seconds:2140,centiseconds:214000,gameTime:'0:35:40.00'};delete next.speedrunTimingCorrection;
 assert.doesNotMatch(recordPages([next],template).get('speedrun/index.html'),/측정 기준 통일에 따른 보정/);
});

test('approved records become initial HTML, per-league pages and a stable channel page',()=>{
 const hall=record({name:'한동그라미1'}),run=record({id:2,name:'송엘',kind:'speedrun',channelId:other,seconds:996.32,centiseconds:99632,gameTime:'0:16:36.32'});
 const pages=recordPages([run,hall],template),html=pages.get('index.html');
 assert.match(html,/data-record-id="1"/);assert.match(html,/data-record-id="2"/);
 assert.match(html,new RegExp(`href="/streamers/${channel}/"`));
 assert.match(pages.get('speedrun/index.html'),/송엘.*16분 36\.32초/);
 assert.match(pages.get('hall-of-fame/index.html'),/한동그라미1.*1시간 24분 53초/);
 const detail=pages.get(`streamers/${other}/index.html`);
 assert.ok(detail.includes(`<link rel="canonical" href="${SITE}/streamers/${other}/">`));
 assert.match(detail,/로딩 미니게임 \+ 본편 클리어 시간/);
 assert.equal(structured(detail)['@graph'][1].numberOfItems,1);
 const sitemap=pages.get('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,6);
 for(const slug of ['hall-of-fame','balloon-cup','speedrun'])assert.ok(sitemap.includes(`${SITE}/${slug}/`));
 assert.ok(!sitemap.includes('submit'));assert.ok(!sitemap.includes('record-snapshots'));assert.ok(!sitemap.includes('lastmod'));
});

test('ties share the same rank, dates never break ties and speedruns retain hundredths',()=>{
 const a=record({id:3,kind:'speedrun',seconds:996.32,centiseconds:99632,gameTime:'0:16:36.32',clearDate:'2026-12-10'});
 const b=record({...a,id:2,channelId:other,clearDate:'2026-12-14'});
 const c=record({...a,id:4,channelId:'c'.repeat(32),seconds:996.33,centiseconds:99633,gameTime:'0:16:36.33'});
 const pages=recordPages([c,a,b],template),list=structured(pages.get('speedrun/index.html'))['@graph'][1].itemListElement;
 assert.match(list[0].item.url,/#record-2$/);assert.match(list[0].item.name,/스피드런 1위/);assert.match(list[1].item.name,/스피드런 1위/);assert.match(list[2].item.name,/스피드런 3위/);
 assert.equal(duration(c),'16분 36.33초');assert.equal(duration(record({seconds:3600})),'1시간 0초');
});

test('one channel keeps one URL across nickname changes and multiple leagues',()=>{
 const a=record({name:'현재 이름'}),b=record({id:2,kind:'shortcut',seconds:3500,gameTime:'0:58:20'});
 const pages=recordPages([a,b],template);assert.equal([...pages.keys()].filter(path=>path.startsWith('streamers/')).length,1);
 assert.equal(structured(pages.get(`streamers/${channel}/index.html`))['@graph'][1].numberOfItems,2);
 assert.ok(recordPages([{...a,name:'변경된 이름'}],template).has(`streamers/${channel}/index.html`));
});

test('names, evidence and structured data cannot inject markup, scripts or output paths',()=>{
 const attack='</script><script>alert("x")</script>&',row=record({name:attack,channelId:'../../private',channelUrl:'javascript:alert(1)',clipUrl:'javascript:alert(1)',vodUrl:'https://chzzk.naver.com/video/1?a=1&b="quoted"',channelImageUrl:'https://elsewhere.example/image.png'});
 const pages=recordPages([row],template),detail=pages.get('streamers/record-1/index.html');
 assert.ok(detail);assert.ok(![...pages.keys()].some(path=>path.includes('..')));assert.ok(!detail.includes(attack));assert.ok(!detail.includes('href="javascript:'));
 assert.ok(detail.includes('&lt;/script&gt;'));assert.ok(detail.includes('/profile-placeholder.svg'));assert.ok(detail.includes('&amp;b='));
 assert.equal(structured(detail)['@graph'][0].name,attack+' 로딩게임 기록·순위 | 끝나지않는NowLoading');
 const main=structured(pages.get('index.html'));assert.equal(main['@graph'][1].mainEntity[0].itemListElement[0].item.name.startsWith(attack),true);
});

test('empty pages stay useful and a replaced snapshot removes revoked streamer URLs',()=>{
 const initial=recordPages([record()],template),empty=recordPages([],template);
 assert.ok(initial.has(`streamers/${channel}/index.html`));assert.ok(!empty.has(`streamers/${channel}/index.html`));
 assert.equal((empty.get('sitemap.xml').match(/<loc>/g)||[]).length,4);
 assert.match(empty.get('speedrun/index.html'),/아직 등재된 스피드런 기록이 없습니다/);
 assert.throws(()=>recordPages([record({seconds:NaN})],template),/승인 기록/);
});

test('league statistics are visible without JavaScript and match search and structured descriptions',()=>{
 const rows=[record({name:'최소 표본'}),record({id:2,channelId:other,name:'최대 표본',seconds:7000,gameTime:'1:56:40'})];
 const pages=recordPages(rows,template),league=pages.get('hall-of-fame/index.html'),main=pages.get('index.html');
 for(const phrase of ['평균 1시간 40분 47초','최소 1시간 24분 53초 (최소 표본)','최대 1시간 56분 40초 (최대 표본)']){
  assert.ok(league.includes(phrase));assert.ok(structured(league)['@graph'][0].description.includes(phrase));assert.ok(structured(league)['@graph'][1].description.includes(phrase));
 }
 assert.match(league,/명예의 전당 평균·최소·최대 시간/);assert.match(league,/href="\/streamers\/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\/"/);
 assert.match(main,/data-league-statistics="record"/);assert.match(main,/id="chartAverage"><span[^>]*>1:40:47<\/span>/);
 assert.match(main,/<meta\s+name="description"\s+content="[^"]*명예의 전당 평균 1시간 40분 47초/);
 assert.match(main,/<meta\s+property="og:description"\s+content="[^"]*명예의 전당 평균 1시간 40분 47초/);
 assert.ok(structured(main)['@graph'][1].hasPart[0].description.includes('평균 1시간 40분 47초'));
 const run=record({kind:'speedrun',seconds:996.32,centiseconds:99632,gameTime:'0:16:36.32'}),speed=recordPages([run],template).get('speedrun/index.html');
 assert.match(speed,/<meta name="description" content="[^"]*평균 16분 36\.32초/);
});
