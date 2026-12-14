/* Public deployment polling only. No submission API, Worker or database requests. */
(() => {
  'use strict';
  const MAX_RECORDS=5000,MAX_BYTES=5*1024*1024;
  function descriptor(value) {
    return !!value&&value.version===1&&value.recordSchema===4&&Number.isSafeInteger(value.revision)&&value.revision>=0&&/^[a-f0-9]{64}$/.test(value.hash)&&value.path===`record-snapshots/${value.hash}.json`;
  }
  function snapshot(value,version) {
    if(!value||value.version!==1||value.recordSchema!==4||value.revision!==version.revision||!Array.isArray(value.records)||value.records.length>MAX_RECORDS)return false;
    const ids=new Set();
    return value.records.every(row=>{
      if(!row||!Number.isSafeInteger(row.id)||row.id<=0||ids.has(row.id)||!['record','shortcut','speedrun'].includes(row.kind)||!Number.isFinite(row.seconds)||row.seconds<=0||row.seconds>3600000||typeof row.name!=='string'||!row.name.length||row.name.length>100||typeof row.gameTime!=='string'||row.gameTime.length>24||!/^\d{4}-\d{2}-\d{2}$/.test(row.clearDate))return false;
      if(row.kind==='speedrun'&&(!Number.isSafeInteger(row.centiseconds)||row.centiseconds<=0||Math.abs(row.centiseconds-row.seconds*100)>.01))return false;
      if(row.speedrunUpdateCount!==undefined&&(!Number.isSafeInteger(row.speedrunUpdateCount)||row.speedrunUpdateCount<0))return false;
      if(row.speedrunTimingCorrection!==undefined&&(row.kind!=='speedrun'||typeof row.speedrunTimingCorrection!=='boolean'))return false;
      if(row.kind==='speedrun'&&row.speedrunUpdateCount>0&&!row.speedrunPrevious)return false;
      if(row.speedrunPrevious!==undefined){const previous=row.speedrunPrevious;if(row.kind!=='speedrun'||!previous||!Number.isSafeInteger(previous.id)||previous.id<=0||!Number.isSafeInteger(previous.centiseconds)||previous.centiseconds<=row.centiseconds||typeof previous.gameTime!=='string'||previous.gameTime.length>24||!/^\d{4}-\d{2}-\d{2}$/.test(previous.clearDate)||!row.speedrunUpdateCount)return false;}
      ids.add(row.id);return true;
    });
  }
  async function digest(text) {
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  function create({initial,initialRecords,apply,canApply=()=>true,deferred=()=>{},fetchImpl=(...args)=>fetch(...args),hash=digest,
    visible=()=>!document.hidden,online=()=>navigator.onLine!==false,random=Math.random,now=Date.now,
    later=setTimeout,cancel=clearTimeout}={}) {
    let known=descriptor(initial)?initial:null,pending=null,timer,controller,inFlight=false,active=false,failures=0,lastAttempt=-Infinity;
    // Deployment can change between the initial data.js and bootstrap requests.
    const bootstrap=known&&initialRecords?Promise.resolve().then(()=>hash(JSON.stringify({version:1,recordSchema:4,revision:known.revision,records:initialRecords})+'\n')).then(value=>{if(value!==known.hash)known=null;}).catch(()=>{known=null;}):Promise.resolve();
    const jitter=(base,spread)=>base+Math.floor(random()*spread);
    const available=()=>active&&visible()&&online();
    function schedule(ms){cancel(timer);timer=undefined;if(available())timer=later(check,ms);}
    function flushPending() {
      if(!pending||!available())return false;
      if(!canApply()){deferred(pending.value.records);return false;}
      const next=pending;
      apply(next.value.records,next.version);
      pending=null;return true;
    }
    async function read(path,limit) {
      const response=await fetchImpl(path,{credentials:'omit',redirect:'error',signal:controller.signal,cache:'default'});
      if(!response.ok||Number(response.headers?.get('content-length'))>limit)throw Error('Public records unavailable');
      const text=await response.text();if(text.length>limit)throw Error('Public records too large');return text;
    }
    async function check() {
      if(inFlight||!available())return;
      cancel(timer);timer=undefined;inFlight=true;lastAttempt=now();controller=new AbortController();
      let timedOut=false;
      const timeout=later(()=>{timedOut=true;controller?.abort();},10000);
      try {
        await bootstrap;
        flushPending();
        const version=JSON.parse(await read('record-version.json',2048));
        if(!descriptor(version))throw Error('Unsupported public record version');
        if(version.revision>=(known?.revision ?? 0)&&version.hash!==known?.hash){
          const text=await read(version.path,MAX_BYTES),value=JSON.parse(text);
          if(!snapshot(value,version)||await hash(text)!==version.hash)throw Error('Public deployment snapshot mismatch');
          if(!controller.signal.aborted&&available()){
            pending={version,value};known=version;flushPending();
          }
        }
        failures=0;
      }catch{
        if(timedOut||!controller.signal.aborted)failures=Math.min(failures+1,4);
        // Keep the last working records on network, schema or deployment failure.
      }finally{
        cancel(timeout);controller=null;inFlight=false;
        schedule(failures?jitter(Math.min(300000,30000*2**failures),15000):jitter(30000,30000));
      }
    }
    return {
      start(){active=true;schedule(jitter(5000,10000));},
      pause(){active=false;cancel(timer);timer=undefined;controller?.abort();},
      resume(){active=true;if(available()){flushPending();schedule(Math.max(jitter(1000,4000),lastAttempt+10000-now()));}},
      stop(){active=false;cancel(timer);controller?.abort();},
      flushPending,check,
    };
  }
  const api={descriptor,snapshot,create};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.NowloadingLiveRecords=api;
})();
