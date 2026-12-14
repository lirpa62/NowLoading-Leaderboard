/* Pending states come from the submission API, independently of public deployments. */
(() => {
  'use strict';
  const pendingStatuses=new Set(['queued','processing','review']);
  function pendingRows(value) {
    if(!value?.ok||!Array.isArray(value.rows)||value.rows.length>200)throw Error('Invalid pending records');
    const ids=new Set();
    return value.rows.filter(row=>{
      if(!row||!Number.isSafeInteger(row.id)||row.id<=0||typeof row.status!=='string')throw Error('Invalid pending record');
      if(!pendingStatuses.has(row.status)||ids.has(row.id))return false;
      if(typeof row.streamerName!=='string'||!row.streamerName.length||row.streamerName.length>100||!['record','shortcut','speedrun','ending'].includes(row.kind)||typeof row.gameTime!=='string'||row.gameTime.length>24)throw Error('Invalid pending record');
      ids.add(row.id);return true;
    });
  }
  function create({url,render,initialRecords=[],fetchImpl=(...args)=>fetch(...args),visible=()=>!document.hidden,online=()=>navigator.onLine!==false,
    random=Math.random,now=Date.now,later=setTimeout,cancel=clearTimeout}={}) {
    const published=new Set(initialRecords.map(row=>row.id));
    let rows=[],signature=null,active=false,timer,controller,inFlight=false,failures=0,lastAttempt=-Infinity;
    const available=()=>active&&visible()&&online();
    const current=()=>rows.filter(row=>!published.has(row.id));
    const jitter=(base,spread)=>base+Math.floor(random()*spread);
    function refresh() {
      const next=current(),key=JSON.stringify(next);
      if(key!==signature){signature=key;render(next);}
    }
    function schedule(delay){cancel(timer);timer=undefined;if(available())timer=later(check,delay);}
    function soon(){if(available()&&!inFlight)schedule(Math.max(jitter(1000,4000),lastAttempt+30000-now()));}
    async function check() {
      if(inFlight||!available())return;
      cancel(timer);timer=undefined;inFlight=true;lastAttempt=now();controller=new AbortController();
      let timedOut=false,retryAfter=0;
      const timeout=later(()=>{timedOut=true;controller?.abort();},10000);
      try {
        const response=await fetchImpl(url,{credentials:'omit',redirect:'error',cache:'default',signal:controller.signal});
        if(!response.ok){const seconds=Number(response.headers?.get('retry-after'));if(Number.isFinite(seconds)&&seconds>0)retryAfter=seconds*1000;throw Error('Pending records unavailable');}
        if(Number(response.headers?.get('content-length'))>128*1024)throw Error('Pending records too large');
        const text=await response.text();if(text.length>128*1024)throw Error('Pending records too large');
        const next=pendingRows(JSON.parse(text));
        if(!controller.signal.aborted&&available()){rows=next;refresh();failures=0;}
      }catch{
        // A failed request cannot tell us whether a submission was resolved.
        if(timedOut||!controller.signal.aborted)failures=Math.min(failures+1,4);
      }finally{
        const interrupted=controller.signal.aborted&&!timedOut;
        cancel(timeout);controller=null;inFlight=false;
        const delay=failures?Math.max(retryAfter,jitter(Math.min(300000,30000*2**failures),15000)):current().length?jitter(60000,30000):jitter(180000,60000);
        if(interrupted&&available())soon();else schedule(delay);
      }
    }
    return {
      start(){active=true;refresh();return check();},
      pause(){active=false;cancel(timer);timer=undefined;controller?.abort();},
      resume(){active=true;soon();},
      stop(){active=false;cancel(timer);controller?.abort();},
      setPublished(records){for(const row of records)if(Number.isSafeInteger(row.id)&&row.id>0)published.add(row.id);refresh();soon();},
      check,
    };
  }
  const api={create,pendingRows};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.NowloadingPendingRecords=api;
})();
