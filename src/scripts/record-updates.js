/* Publication-based notices and exact, hundredth-second personal-best changes. */
(() => {
  'use strict';
  const WINDOW_MS=24*60*60*1000;
  const quietFields=new Set(['clearDate','clipUrl','badgeClipUrl','vodUrl','endingClipUrl','endingBadgeClipUrl','endingVodUrl']);
  function announcementValue(value) {
    if(Array.isArray(value))return value.map(announcementValue);
    if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(key=>!quietFields.has(key)).map(key=>[key,announcementValue(value[key])]));
    return value;
  }
  function changes(before,after) {
    const old=new Map(before.map(row=>[row.id,JSON.stringify(announcementValue(row))])),nextIds=new Set(after.map(row=>row.id));
    return {added:after.filter(row=>!old.has(row.id)),changed:after.filter(row=>old.has(row.id)&&old.get(row.id)!==JSON.stringify(announcementValue(row))),removed:before.filter(row=>!nextIds.has(row.id))};
  }
  function progress(row) {
    const previous=row?.speedrunPrevious,count=row?.speedrunUpdateCount;
    if(row?.kind!=='speedrun'||!Number.isSafeInteger(count)||count<1||!previous||!Number.isSafeInteger(previous.centiseconds)||!Number.isSafeInteger(row.centiseconds)||row.centiseconds<=0||previous.centiseconds<=row.centiseconds)return null;
    return {previous,improvement:previous.centiseconds-row.centiseconds,count};
  }
  function recent(row,now=Date.now()) {
    const listed=typeof row?.listedAt==='string'?Date.parse(row.listedAt):NaN;
    return Number.isFinite(listed)&&now>=listed&&now<listed+WINDOW_MS;
  }
  function label(row,now=Date.now()){return recent(row,now)?progress(row)?'NEW RECORD':'NEW':'';}
  function format(ticks) {
    if(!Number.isSafeInteger(ticks)||ticks<0)return '';
    const seconds=Math.floor(ticks/100);
    return `${Math.floor(seconds/3600)}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}.${String(ticks%100).padStart(2,'0')}`;
  }
  const api={WINDOW_MS,progress,recent,label,format,changes};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else globalThis.NowloadingRecordUpdates=api;
})();
