import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {progress,recent,label,format,WINDOW_MS}=createRequire(import.meta.url)('../src/scripts/record-updates.js');
const now=Date.parse('2026-12-14T03:00:00Z');
const row={kind:'speedrun',centiseconds:119645,speedrunUpdateCount:2,speedrunPrevious:{id:10,centiseconds:120000,gameTime:'0:20:00.00'},listedAt:new Date(now-1000).toISOString()};
test('personal best changes use exact hundredths and exclude first registrations',()=>{
 assert.deepEqual(progress(row),{previous:row.speedrunPrevious,improvement:355,count:2});assert.equal(format(355),'0:00:03.55');assert.equal(format(1),'0:00:00.01');
 for(const change of [{kind:'record'},{speedrunUpdateCount:0},{speedrunPrevious:null},{centiseconds:120000},{centiseconds:120001},{centiseconds:119645.1}])assert.equal(progress({...row,...change}),null);
});
test('new and new-record notices expire exactly 24 hours after publication, not the clear date',()=>{
 assert.equal(label(row,now),'NEW RECORD');assert.equal(label({...row,speedrunUpdateCount:0},now),'NEW');assert.equal(label({...row,kind:'shortcut'},now),'NEW');
 const listed=Date.parse(row.listedAt);assert.equal(recent(row,listed),true);assert.equal(recent(row,listed-1),false);assert.equal(recent(row,listed+WINDOW_MS-1),true);assert.equal(recent(row,listed+WINDOW_MS),false);
 assert.equal(label({...row,listedAt:'invalid'},now),'');assert.equal(label({...row,listedAt:null},now),'');
});
