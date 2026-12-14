import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {create,pendingRows}=createRequire(import.meta.url)('../src/scripts/pending-records.js');
const row=(id=52,status='queued')=>({id,status,kind:'shortcut',streamerName:'카린',gameTime:'3:14:45'});
function fixture({initialRecords=[],fetchImpl}={}){
 const jobs=new Map(),requests=[],rendered=[];let serial=0,clock=0,shown=true,connected=true,body={ok:true,rows:[row()]},handler=fetchImpl;
 const updater=create({url:'https://api.example/api/nowloading/pending',initialRecords,render:rows=>rendered.push(rows),random:()=>0,now:()=>clock,visible:()=>shown,online:()=>connected,later:(fn,delay)=>{jobs.set(++serial,{fn,delay});return serial;},cancel:id=>jobs.delete(id),fetchImpl:async(url,options)=>{requests.push({url,options});return handler?handler(url,options):{ok:true,text:async()=>JSON.stringify(body)};}});
 return {updater,jobs,requests,rendered,body:value=>{body=value;},fetch:value=>{handler=value;},time:value=>{clock=value;},show:value=>{shown=value;},online:value=>{connected=value;}};
}
test('queued, processing and manual-review labels refresh; empty results clear resolved records',async()=>{
 const f=fixture();await f.updater.start();assert.equal(f.rendered.at(-1)[0].status,'queued');
 for(const status of ['processing','review']){f.body({ok:true,rows:[row(52,status)]});await f.updater.check();assert.equal(f.rendered.at(-1)[0].status,status);}
 f.body({ok:true,rows:[]});await f.updater.check();assert.deepEqual(f.rendered.at(-1),[]);assert.equal([...f.jobs.values()][0].delay,180000);
});
test('historical OCR report fields cannot keep approved or rejected submissions pending',()=>{
 const approved={...row(52,'approved'),report:{approved:false,errorCode:'OCR_TIMEOUT',adminEdited:true}};
 assert.deepEqual(pendingRows({ok:true,rows:[approved,row(53,'rejected'),row(54,'review')]}),[row(54,'review')]);
 assert.throws(()=>pendingRows({ok:true,rows:null}));
});
test('published record IDs immediately remove entries and suppress stale cached API responses',async()=>{
 const f=fixture();await f.updater.start();f.updater.setPublished([{id:52}]);assert.deepEqual(f.rendered.at(-1),[]);assert.equal([...f.jobs.values()][0].delay,30000);
 f.body({ok:true,rows:[row()]});await f.updater.check();assert.deepEqual(f.rendered.at(-1),[]);
 const already=fixture({initialRecords:[{id:52}]});await already.updater.start();assert.deepEqual(already.rendered.at(-1),[]);
});
test('unchanged results preserve DOM and event checks respect cache-friendly throttling',async()=>{
 const f=fixture();await f.updater.start();const count=f.rendered.length;await f.updater.check();assert.equal(f.rendered.length,count);assert.equal([...f.jobs.values()][0].delay,60000);
 f.updater.resume();f.updater.resume();assert.equal([...f.jobs.values()][0].delay,30000);
 for(const {url,options} of f.requests){assert.equal(url,'https://api.example/api/nowloading/pending');assert.equal(options.credentials,'omit');assert.equal(options.cache,'default');assert.equal(options.redirect,'error');}
});
test('failed, invalid and rate-limited responses retain the last known pending records and back off',async()=>{
 const f=fixture();await f.updater.start();f.fetch(async()=>({ok:false,headers:{get:()=>120}}));await f.updater.check();assert.equal(f.rendered.at(-1)[0].id,52);assert.equal([...f.jobs.values()][0].delay,120000);
 f.fetch(async()=>({ok:true,text:async()=>'not json'}));await f.updater.check();assert.equal(f.rendered.at(-1)[0].id,52);assert.equal([...f.jobs.values()][0].delay,120000);
 f.fetch(null);f.body({ok:true,rows:[]});await f.updater.check();assert.deepEqual(f.rendered.at(-1),[]);
});
test('hidden and offline tabs stop checks; returning tabs are delayed without overlapping requests',async()=>{
 const f=fixture();await f.updater.start();f.show(false);f.updater.pause();await f.updater.check();assert.equal(f.requests.length,1);assert.equal(f.jobs.size,0);
 f.show(true);f.online(false);f.updater.resume();assert.equal(f.jobs.size,0);f.online(true);f.updater.resume();assert.equal([...f.jobs.values()][0].delay,30000);
 let release;f.fetch(()=>new Promise(resolve=>{release=resolve;}));const running=f.updater.check();await Promise.resolve();await f.updater.check();assert.equal(f.requests.length,2);
 f.updater.setPublished([{id:52}]);release({ok:true,text:async()=>JSON.stringify({ok:true,rows:[row()]})});await running;assert.deepEqual(f.rendered.at(-1),[]);
});
test('timed-out checks back off and do not strand a visible stale processing label',async()=>{
 const f=fixture();await f.updater.start();f.fetch((_url,{signal})=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout')))));
 const work=f.updater.check();await Promise.resolve();[...f.jobs.values()].find(job=>job.delay===10000).fn();await work;assert.equal([...f.jobs.values()][0].delay,60000);assert.equal(f.rendered.at(-1)[0].status,'queued');
 f.fetch(null);f.body({ok:true,rows:[row(52,'review')]});await f.updater.check();assert.equal(f.rendered.at(-1)[0].status,'review');
});
test('a quick tab return during an aborted request ignores its response and schedules a fresh check',async()=>{
 const f=fixture();await f.updater.start();let release;
 f.fetch(()=>new Promise(resolve=>{release=resolve;}));const running=f.updater.check();await Promise.resolve();
 f.show(false);f.updater.pause();f.show(true);f.updater.resume();
 release({ok:true,text:async()=>JSON.stringify({ok:true,rows:[]})});await running;
 assert.equal(f.rendered.at(-1)[0].id,52);assert.equal([...f.jobs.values()][0].delay,30000);
 f.fetch(null);f.body({ok:true,rows:[]});f.time(30000);await f.updater.check();assert.deepEqual(f.rendered.at(-1),[]);
});
