import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {recordSnapshot} from '../scripts/record-snapshot.mjs';
const {create,descriptor,snapshot}=createRequire(import.meta.url)('../src/scripts/live-records.js');
const hash=text=>createHash('sha256').update(text).digest('hex');
const record=(id=1)=>({id,kind:'record',name:`표본 ${id}`,seconds:3600+id,gameTime:'1:00:01',clearDate:'2026-12-13'});
function published(revision,records=[record()]){
 return recordSnapshot(`// Generated public records.\nglobalThis.NOWLOADING_RECORDS = ${JSON.stringify(records)};\n`,JSON.stringify({version:1,recordSchema:4,revision,recordIds:records.map(row=>row.id)}));
}
function fixture({initial=published(1),next=published(2),canApply=()=>true,fetchImpl,initialRecords}={}){
 const jobs=new Map(),requests=[],applied=[],deferred=[];let id=0,clock=0,shown=true,connected=true;
 const respond=async(path,options)=>{requests.push({path,options});return {ok:true,headers:{get:()=>null},text:async()=>path==='record-version.json'?JSON.stringify(next.version):next.content};};
 const updater=create({initial:initial.version,initialRecords,canApply,hash:async text=>hash(text),visible:()=>shown,online:()=>connected,random:()=>0,now:()=>clock,
  apply:rows=>applied.push(rows),deferred:()=>deferred.push(true),fetchImpl:fetchImpl?((path,options)=>{requests.push({path,options});return fetchImpl(path,options);}):respond,
  later:(fn,delay)=>{jobs.set(++id,{fn,delay});return id;},cancel:key=>jobs.delete(key)});
 updater.start();
 return {updater,jobs,requests,applied,deferred,show:value=>{shown=value;},connect:value=>{connected=value;},time:value=>{clock=value;}};
}
test('build creates a deterministic public version and matching content hash without executing data.js',()=>{
 const a=published(1),b=published(1);assert.deepEqual(a,b);assert.equal(hash(a.content),a.version.hash);assert.equal(descriptor(a.version),true);assert.equal(snapshot(JSON.parse(a.content),a.version),true);
 assert.throws(()=>recordSnapshot('globalThis.NOWLOADING_RECORDS = []; throw Error("do not execute")','{}'));
 assert.throws(()=>recordSnapshot('globalThis.NOWLOADING_RECORDS = [{"id":1}];',JSON.stringify({version:1,recordSchema:4,revision:1,recordIds:[1,1]})));
});
test('speedrun publication accepts exact prior records and rejects misleading improvement metadata',()=>{
 const row={...record(7),kind:'speedrun',seconds:1196.45,centiseconds:119645,speedrunUpdateCount:2,speedrunPrevious:{id:6,centiseconds:120000,gameTime:'0:20:00.00',clearDate:'2026-12-11'}};
 const p=published(2,[row]),value=JSON.parse(p.content);assert.equal(snapshot(value,p.version),true);
 for(const change of [{speedrunUpdateCount:-1},{speedrunPrevious:null},{speedrunPrevious:{...row.speedrunPrevious,centiseconds:119645}},{speedrunUpdateCount:0}])assert.equal(snapshot({...value,records:[{...row,...change}]},p.version),false);
 const legacy={...row};delete legacy.speedrunPrevious;delete legacy.speedrunUpdateCount;assert.equal(snapshot({...value,records:[legacy]},p.version),true);
});
test('unchanged deployments only request the tiny stable version URL and preserve browser caching',async()=>{
 const p=published(1),f=fixture({next:p});await f.updater.check();await f.updater.check();assert.equal(f.requests.length,2);assert.equal(f.applied.length,0);
 for(const {path,options} of f.requests){assert.equal(path,'record-version.json');assert.equal(options.cache,'default');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(path.includes('?'),false);}
 assert.equal([...f.jobs.values()][0].delay,30000);
});
test('timing correction metadata accepts only a boolean on a speedrun',()=>{
 const row={...record(7),kind:'speedrun',seconds:2145.54,centiseconds:214554,speedrunTimingCorrection:true};
 const p=published(2,[row]),value=JSON.parse(p.content);assert.equal(snapshot(value,p.version),true);
 for(const patched of [{...row,speedrunTimingCorrection:'yes'},{...row,kind:'record'}])assert.equal(snapshot({...value,records:[patched]},p.version),false);
});
test('a new deployment fetches a hash-named snapshot once and applies only verified records',async()=>{
 const next=published(2,[record(1),record(2)]),f=fixture({next});await f.updater.check();assert.deepEqual(f.applied,[[record(1),record(2)]]);assert.equal(f.requests[1].path,next.version.path);
 await f.updater.check();assert.equal(f.requests.length,3);assert.equal(f.applied.length,1);
});
test('reading a menu defers application without repeatedly downloading the same snapshot',async()=>{
 let free=false;const f=fixture({canApply:()=>free});await f.updater.check();assert.equal(f.applied.length,0);assert.equal(f.deferred.length,1);
 await f.updater.check();assert.equal(f.requests.length,3);free=true;assert.equal(f.updater.flushPending(),true);assert.equal(f.applied.length,1);
});
test('invalid, mixed-deployment and duplicate-ID snapshots preserve the existing display and back off',async()=>{
 for(const broken of ['{"bad":true}',published(3).content,JSON.stringify({...JSON.parse(published(2).content),records:[record(1),record(1)]})]){
  const p=published(2),f=fixture({fetchImpl:async path=>({ok:true,text:async()=>path==='record-version.json'?JSON.stringify(p.version):broken})});
  await f.updater.check();assert.equal(f.applied.length,0);assert.equal([...f.jobs.values()][0].delay,60000);
  await f.updater.check();assert.equal([...f.jobs.values()][0].delay,120000);
 }
});
test('unsupported descriptors cannot direct the browser to an external URL or arbitrary path',async()=>{
 for(const patch of [{path:'https://api.invalid/records'},{hash:'../private'},{recordSchema:5}]){
  const version={...published(2).version,...patch},f=fixture({fetchImpl:async()=>({ok:true,text:async()=>JSON.stringify(version)})});await f.updater.check();assert.equal(f.requests.length,1);assert.equal(f.applied.length,0);
 }
});
test('older cached deployments never replace a newer displayed revision',async()=>{
 const f=fixture({initial:published(3),next:published(2)});await f.updater.check();assert.equal(f.applied.length,0);assert.equal(f.requests.length,1);
});
test('hidden and offline pages stop polling, and tab returns are delayed rather than synchronized',async()=>{
 const f=fixture();f.show(false);f.updater.pause();await f.updater.check();assert.equal(f.requests.length,0);assert.equal(f.jobs.size,0);
 f.show(true);f.connect(false);f.updater.resume();assert.equal(f.jobs.size,0);
 f.connect(true);f.updater.resume();assert.equal([...f.jobs.values()][0].delay,1000);await f.updater.check();
 f.time(1000);f.updater.resume();assert.equal([...f.jobs.values()][0].delay,9000);
});
test('overlapping checks share one in-flight request',async()=>{
 let release;const pending=new Promise(resolve=>{release=resolve;}),p=published(1);
 const f=fixture({fetchImpl:async()=>{await pending;return {ok:true,text:async()=>JSON.stringify(p.version)};}});
 const running=f.updater.check();await Promise.resolve();await f.updater.check();assert.equal(f.requests.length,1);release();await running;assert.equal(f.requests.length,1);
});
test('a deployment switch between initial scripts is repaired even at the same revision',async()=>{
 const f=fixture({initial:published(2),next:published(2),initialRecords:[record(9)]});await f.updater.check();assert.equal(f.requests.length,2);assert.deepEqual(f.applied,[[record(1)]]);
});

test('timed-out checks back off instead of creating a fast abort-and-retry loop',async()=>{
 const f=fixture({fetchImpl:async(_path,{signal})=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout'))))});
 const running=f.updater.check();await Promise.resolve();await Promise.resolve();
 const deadline=[...f.jobs.values()].find(job=>job.delay===10000);assert.ok(deadline);deadline.fn();await running;
 assert.equal([...f.jobs.values()][0].delay,60000);assert.equal(f.applied.length,0);
});
test('simultaneously opened viewers get dispersed initial and recurring checks',async()=>{
 const initial=published(1),scheduled=[];
 for(let i=0;i<1000;i++){
  let delay;
  const updater=create({initial:initial.version,apply:()=>assert.fail('no update'),visible:()=>true,online:()=>true,random:()=>i/1000,
   later:(_fn,ms)=>{delay=ms;return 1;},cancel:()=>{},fetchImpl:async()=>({ok:true,text:async()=>JSON.stringify(initial.version)})});
  updater.start();const first=delay;await updater.check();scheduled.push({first,next:delay});updater.stop();
 }
 assert.equal(scheduled[0].first,5000);assert.ok(scheduled.at(-1).first<15000);
 assert.ok(new Set(scheduled.map(value=>value.first)).size>900);
 assert.equal(scheduled[0].next,30000);assert.ok(scheduled.at(-1).next<60000);
 const buckets=new Map();for(const value of scheduled){const second=Math.floor(value.next/1000);buckets.set(second,(buckets.get(second)||0)+1);}
 assert.equal(buckets.size,30);assert.ok(Math.max(...buckets.values())<=34);
});
