import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {statistics,statisticsText,humanTime,clockTime}=createRequire(import.meta.url)('../src/scripts/record-updates.js');
const record=(id,seconds,kind='record')=>({id,seconds,kind,name:`스트리머 ${id}`});

test('league statistics include every current record once, isolate leagues and retain extreme ties',()=>{
 const rows=[record(3,120),record(2,60),record(1,60),record(4,120),record(5,1,'shortcut')],original=[...rows];
 const stats=statistics(rows,'record');
 assert.deepEqual({count:stats.count,average:stats.average,min:stats.minimum,max:stats.maximum},{count:4,average:90,min:60,max:120});
 assert.deepEqual(stats.minimumRows.map(row=>row.id),[1,2]);assert.deepEqual(stats.maximumRows.map(row=>row.id),[3,4]);assert.deepEqual(rows,original);
 const text=statisticsText(stats);assert.match(text,/승인된 4명/);assert.match(text,/평균 1분 30초/);assert.match(text,/최소 1분 0초 \(스트리머 1 외 1명\)/);assert.match(text,/최대 2분 0초 \(스트리머 4 외 1명\)/);
 assert.equal(statistics(rows,'shortcut').average,1);
});
test('average rounding agrees with chart precision and carries into the next minute or hour',()=>{
 const ordinary=statistics([record(1,3599),record(2,3600)],'record');assert.equal(ordinary.average,3599.5);assert.equal(humanTime(ordinary.average,'record'),'1시간 0초');assert.equal(clockTime(ordinary.average,'record'),'1:00:00');
 const runs=[{...record(1,59.99,'speedrun'),centiseconds:5999},{...record(2,60,'speedrun'),centiseconds:6000}];
 const stats=statistics(runs,'speedrun');assert.equal(stats.average,5999.5);assert.equal(humanTime(stats.average,'speedrun'),'1분 0.00초');assert.equal(clockTime(stats.average,'speedrun'),'0:01:00.00');assert.equal(humanTime(stats.minimum,'speedrun'),'59.99초');
 assert.equal(humanTime(359999.5,'speedrun'),'1시간 0.00초');assert.equal(clockTime(359999.5,'speedrun'),'1:00:00.00');
});
test('empty and single-record leagues do not invent a zero average or omit real extrema',()=>{
 assert.equal(statistics([],'record'),null);assert.match(statisticsText(null),/계산하지 않았습니다/);assert.equal(humanTime(NaN,'record'),'');
 const stats=statistics([{...record(1,996.32,'speedrun'),centiseconds:99632}],'speedrun');
 assert.equal(stats.count,1);assert.equal(stats.average,stats.minimum);assert.equal(stats.average,stats.maximum);assert.match(statisticsText(stats),/평균 16분 36\.32초, 최소 16분 36\.32초.*최대 16분 36\.32초/);
});
