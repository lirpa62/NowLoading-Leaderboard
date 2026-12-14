/* Public record notices, personal-best changes and league time statistics. */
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
  function correction(row){return row?.kind==='speedrun'&&row.speedrunTimingCorrection===true?'측정 기준 통일에 따른 보정':'';}
  function format(ticks) {
    if(!Number.isSafeInteger(ticks)||ticks<0)return '';
    const seconds=Math.floor(ticks/100);
    return `${Math.floor(seconds/3600)}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}.${String(ticks%100).padStart(2,'0')}`;
  }
  function timeParts(value,kind) {
    if(!Number.isFinite(value)||value<0)return null;
    const units=kind==='speedrun'?100:1,rounded=Math.round(value),seconds=Math.floor(rounded/units);
    return {hours:Math.floor(seconds/3600),minutes:Math.floor(seconds%3600/60),seconds:seconds%60,fraction:kind==='speedrun'?'.'+String(rounded%100).padStart(2,'0'):''};
  }
  function humanTime(value,kind) {
    const parts=timeParts(value,kind);if(!parts)return '';
    return [parts.hours?`${parts.hours}시간`:'',parts.minutes?`${parts.minutes}분`:'',`${parts.seconds}${parts.fraction}초`].filter(Boolean).join(' ');
  }
  function clockTime(value,kind) {
    const parts=timeParts(value,kind);return parts?`${parts.hours}:${String(parts.minutes).padStart(2,'0')}:${String(parts.seconds).padStart(2,'0')}${parts.fraction}`:'';
  }
  function statistics(rows,kind) {
    const value=row=>kind==='speedrun'?(Number.isSafeInteger(row.centiseconds)?row.centiseconds:Math.round(row.seconds*100)):row.seconds;
    const records=rows.filter(row=>row.kind===kind&&Number.isFinite(row.seconds)&&row.seconds>0).sort((a,b)=>value(a)-value(b)||a.id-b.id);
    if(!records.length)return null;
    const minimum=value(records[0]),maximum=value(records.at(-1));
    return {kind,count:records.length,average:records.reduce((sum,row)=>sum+value(row),0)/records.length,minimum,maximum,minimumRows:records.filter(row=>value(row)===minimum),maximumRows:records.filter(row=>value(row)===maximum)};
  }
  function statisticsText(stats) {
    if(!stats)return '아직 승인된 기록이 없어 평균·최소·최대 시간을 계산하지 않았습니다.';
    const names=(rows,maximum=false)=>`${(maximum?rows.at(-1):rows[0]).name}${rows.length>1?` 외 ${rows.length-1}명`:''}`;
    const metric=stats.kind==='speedrun'?'로딩 미니게임과 본편 클리어 시간':'로딩에 쓴 시간';
    return `승인된 ${stats.count}명 기준 ${metric} 평균 ${humanTime(stats.average,stats.kind)}, 최소 ${humanTime(stats.minimum,stats.kind)} (${names(stats.minimumRows)}), 최대 ${humanTime(stats.maximum,stats.kind)} (${names(stats.maximumRows,true)}).`;
  }
  const api={WINDOW_MS,progress,recent,label,correction,format,changes,humanTime,clockTime,statistics,statisticsText};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else globalThis.NowloadingRecordUpdates=api;
})();
