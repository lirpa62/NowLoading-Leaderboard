import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {progress,recent,label,correction,format,changes,WINDOW_MS}=createRequire(import.meta.url)('../src/scripts/record-updates.js');
const now=Date.parse('2026-12-14T03:00:00Z');
const row={kind:'speedrun',centiseconds:119645,speedrunUpdateCount:2,speedrunPrevious:{id:10,centiseconds:120000,gameTime:'0:20:00.00'},listedAt:new Date(now-1000).toISOString()};
test('timing correction notice belongs only to the marked current speedrun, never the next improvement',()=>{
 const corrected={...row,speedrunTimingCorrection:true};
 assert.equal(correction(corrected),'측정 기준 통일에 따른 보정');
 for(const next of [row,{...corrected,speedrunTimingCorrection:false},{...corrected,kind:'record'}])assert.equal(correction(next),'');
 assert.equal(progress(corrected).count,progress(row).count);assert.equal(recent(corrected,now),recent(row,now));
});
test('personal best changes use exact hundredths and exclude first registrations',()=>{
 assert.deepEqual(progress(row),{previous:row.speedrunPrevious,improvement:355,count:2});assert.equal(format(355),'0:00:03.55');assert.equal(format(1),'0:00:00.01');
 for(const change of [{kind:'record'},{speedrunUpdateCount:0},{speedrunPrevious:null},{centiseconds:120000},{centiseconds:120001},{centiseconds:119645.1}])assert.equal(progress({...row,...change}),null);
});
test('new and new-record notices expire exactly 24 hours after publication, not the clear date',()=>{
 assert.equal(label(row,now),'NEW RECORD');assert.equal(label({...row,speedrunUpdateCount:0},now),'NEW');assert.equal(label({...row,kind:'shortcut'},now),'NEW');
 const listed=Date.parse(row.listedAt);assert.equal(recent(row,listed),true);assert.equal(recent(row,listed-1),false);assert.equal(recent(row,listed+WINDOW_MS-1),true);assert.equal(recent(row,listed+WINDOW_MS),false);
 assert.equal(label({...row,listedAt:'invalid'},now),'');assert.equal(label({...row,listedAt:null},now),'');
});
test('evidence links and clear-date edits remain silent, including previous speedrun dates',()=>{
 const initial={...row,id:11,clearDate:'2026-12-12',clipUrl:'https://chzzk.naver.com/clips/old',vodUrl:''};
 const edited={...initial,clearDate:'2026-12-13',clipUrl:'',badgeClipUrl:'https://chzzk.naver.com/clips/new',vodUrl:'https://chzzk.naver.com/video/1',endingClipUrl:'https://chzzk.naver.com/clips/ending',endingBadgeClipUrl:'',endingVodUrl:'',speedrunPrevious:{...initial.speedrunPrevious,clearDate:'2026-12-11'}};
 assert.deepEqual(changes([initial],[edited]),{added:[],changed:[],removed:[]});
 const reordered=Object.fromEntries(Object.entries(initial).reverse());assert.deepEqual(changes([initial],[reordered]),{added:[],changed:[],removed:[]});
});
test('new, removed and substantive record edits are still announced alongside silent edits',()=>{
 const initial={...row,id:11};const quiet={...initial,clearDate:'2026-12-13'};
 for(const patch of [{centiseconds:119600},{hasTrueEndingBadge:true},{name:'새 이름'},{speedrunUpdateCount:3}]){
  const edited={...quiet,...patch};assert.deepEqual(changes([initial],[edited]).changed,[edited]);
 }
 const added={...quiet,id:12};assert.deepEqual(changes([initial],[quiet,added]),{added:[added],changed:[],removed:[]});
 assert.deepEqual(changes([initial],[]),{added:[],changed:[],removed:[initial]});
});
