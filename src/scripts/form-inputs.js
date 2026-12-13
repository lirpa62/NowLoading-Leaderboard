/* Date and time inputs share the form's Win95 controls, without external libraries. */
(() => {
  'use strict';
  const units=['Hours','Minutes','Seconds','Hundredths'];
  function utcDate(year,month,day){const value=new Date(0);value.setUTCHours(0,0,0,0);value.setUTCFullYear(year,month-1,day);return value;}
  function isoDate(value){return `${String(value.getUTCFullYear()).padStart(4,'0')}-${String(value.getUTCMonth()+1).padStart(2,'0')}-${String(value.getUTCDate()).padStart(2,'0')}`;}
  function dateParts(value){
    const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');if(!match)return null;
    const [year,month,day]=match.slice(1).map(Number),date=utcDate(year,month,day);
    return year>=1&&year<=9999&&month>=1&&month<=12&&day>=1&&isoDate(date)===value?{year,month,day}:null;
  }
  function shiftDate(value,days){const parts=dateParts(value);return parts?isoDate(utcDate(parts.year,parts.month,parts.day+days)):null;}
  function shiftMonth(value,delta){
    const parts=dateParts(value);if(!parts)return null;
    const total=Math.max(0,Math.min(9999*12-1,(parts.year-1)*12+parts.month-1+delta));
    const year=Math.floor(total/12)+1,month=total%12+1,last=utcDate(year,month+1,0).getUTCDate();
    return isoDate(utcDate(year,month,Math.min(parts.day,last)));
  }
  function monthCells(value){
    const parts=dateParts(value);if(!parts)return [];
    const first=utcDate(parts.year,parts.month,1),offset=first.getUTCDay();
    return Array.from({length:42},(_,index)=>{const date=utcDate(parts.year,parts.month,index-offset+1);return {iso:isoDate(date),day:date.getUTCDate(),outside:date.getUTCMonth()+1!==parts.month};});
  }
  function position(parts){
    if(!Array.isArray(parts)||parts.length!==4||parts.some(value=>value===''||value===null||value===undefined))return null;
    const numbers=parts.map(Number),limits=[9999,59,59,99];
    if(numbers.some((value,index)=>!Number.isInteger(value)||value<0||value>limits[index]))return null;
    const [hours,minutes,seconds,hundredths]=numbers;
    return {text:`${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${String(hundredths).padStart(2,'0')}`,ticks:((hours*3600+minutes*60+seconds)*100)+hundredths};
  }
  const api={dateParts,shiftDate,shiftMonth,monthCells,position,units};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  globalThis.RecordFormInputs=api;
  const form=document.getElementById('recordForm');if(!form)return;
  const $=id=>document.getElementById(id),dateInput=$('clearDate'),dateToggle=$('clearDateToggle');
  const koreaToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const vodParts=prefix=>units.map(unit=>$(prefix+unit));
  api.vodPosition=prefix=>position(vodParts(prefix).map(input=>input.value));
  function syncPositions(){
    for(const prefix of ['vodStart','vodEnd'])$(prefix).value=api.vodPosition(prefix)?.text || '';
    const end=$('vodEndSeconds');end.setCustomValidity('');
    if(!end.matches(':disabled')){
      const start=api.vodPosition('vodStart'),finish=api.vodPosition('vodEnd');
      if(start&&finish&&finish.ticks<=start.ticks)end.setCustomValidity('다시보기 종료 시간은 시작 시간보다 늦게 지정해 주세요.');
    }
  }
  function validateDate(){
    const value=dateInput.value;
    dateInput.setCustomValidity('');
    if(!dateInput.matches(':disabled')&&value&&(!dateParts(value)||value>koreaToday()||(dateInput.min&&value<dateInput.min)))dateInput.setCustomValidity('클리어 날짜를 오늘 또는 이전의 올바른 날짜로 선택해 주세요.');
  }
  const steppers=[];
  let repeatDelay,repeatTimer,repeatTarget;
  function stopRepeat(){clearTimeout(repeatDelay);clearInterval(repeatTimer);repeatTarget=null;}
  function refreshSteppers(){
    for(const {input,up,down} of steppers){
      const disabled=input.matches(':disabled')||!!input.closest('[inert]'),value=Number(input.value || 0);
      for(const [button,blocked,label] of [[up,disabled||value>=Number(input.max),'증가'],[down,disabled||value<=Number(input.min),'감소']]){if(button.disabled!==blocked)button.disabled=blocked;button.setAttribute('aria-label',`${input.getAttribute('aria-label')} ${label}`);}
    }
  }
  form.querySelectorAll('.time-row input[type=number]').forEach(input=>{
    const wrap=document.createElement('span');wrap.className='number-stepper';input.before(wrap);wrap.append(input);
    const arrows=document.createElement('span');arrows.className='number-stepper-buttons';
    const buttons=[['up','증가','▴'],['down','감소','▾']].map(([direction,label,symbol])=>{
      const button=document.createElement('button');button.type='button';button.className='w95-button number-step';button.textContent=symbol;button.tabIndex=-1;
      button.setAttribute('aria-label',`${input.getAttribute('aria-label')} ${label}`);button.setAttribute('aria-controls',input.id);
      function step(){
        if(input.matches(':disabled')||input.closest('[inert]'))return;
        const before=input.value,value=Number(before || 0),next=Math.max(Number(input.min),Math.min(Number(input.max),(Number.isFinite(value)?Math.round(value):0)+(direction==='up'?1:-1)));
        input.value=String(next);
        if(before!==input.value){input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
        refreshSteppers();
      }
      button.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;event.preventDefault();stopRepeat();repeatTarget=button;step();
        repeatDelay=setTimeout(()=>{repeatTimer=setInterval(()=>{if(button.disabled||!button.isConnected){stopRepeat();return;}step();},90);},400);
      });
      button.addEventListener('click',event=>{if(event.detail===0)step();});
      arrows.append(button);return button;
    });
    wrap.append(arrows);steppers.push({input,up:buttons[0],down:buttons[1]});
    for(const type of ['input','change','blur'])input.addEventListener(type,()=>{syncPositions();refreshSteppers();});
  });
  for(const type of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(type,stopRepeat);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRepeat();});

  const popup=document.createElement('div');popup.id='clearDateCalendar';popup.className='w95-window date-calendar';popup.hidden=true;
  popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','false');popup.setAttribute('aria-labelledby','calendarTitle');popup.setAttribute('aria-describedby','calendarKeyboardHelp');
  popup.innerHTML=`<div class="w95-titlebar"><span class="w95-titlebar-icon" aria-hidden="true">▦</span><span id="calendarTitle" class="w95-titlebar-text">클리어 날짜 선택</span><button type="button" class="w95-title-btn" data-calendar-close aria-label="달력 닫기">✕</button></div>
    <div class="date-calendar-body"><div class="calendar-navigation">
      <button type="button" class="w95-button" data-month-shift="-12" aria-label="이전 연도">«</button><button type="button" class="w95-button" data-month-shift="-1" aria-label="이전 달">‹</button>
      <strong id="calendarMonth" aria-live="polite" aria-atomic="true"></strong>
      <button type="button" class="w95-button" data-month-shift="1" aria-label="다음 달">›</button><button type="button" class="w95-button" data-month-shift="12" aria-label="다음 연도">»</button>
    </div><div id="calendarGrid" class="calendar-grid" role="grid" aria-labelledby="calendarMonth"></div>
    <div class="calendar-footer"><button type="button" id="calendarToday" class="w95-button">오늘</button><span id="calendarSelection"></span></div>
    <p id="calendarKeyboardHelp" class="calendar-key-help">방향키로 이동 · Enter 선택 · Esc 닫기</p></div>`;
  document.body.append(popup);
  let focusedDate,opener;
  const dateDisabled=()=>dateInput.matches(':disabled')||!!dateInput.closest('[inert]');
  function closeCalendar(restore=false){
    if(popup.hidden)return;popup.hidden=true;
    for(const control of [dateInput,dateToggle])control.setAttribute('aria-expanded','false');
    if(restore&&!dateDisabled())(opener || dateInput).focus({preventScroll:true});
  }
  function positionCalendar(){
    if(popup.hidden)return;if(dateDisabled()){closeCalendar();return;}
    const rect=dateInput.parentElement.getBoundingClientRect(),viewport=window.visualViewport;
    const left=viewport?.offsetLeft || 0,top=viewport?.offsetTop || 0,width=viewport?.width || innerWidth,height=viewport?.height || innerHeight;
    if(rect.bottom<top+8||rect.top>top+height-40){closeCalendar();return;}
    popup.style.width=`${Math.min(320,width-16)}px`;
    const calendarHeight=popup.offsetHeight,below=rect.bottom+5,above=rect.top-calendarHeight-5;
    popup.style.left=`${Math.max(left+8,Math.min(rect.left,left+width-popup.offsetWidth-8))}px`;
    popup.style.top=`${Math.max(top+8,Math.min(below+calendarHeight<top+height-40?below:above,top+height-calendarHeight-40))}px`;
  }
  function allowed(value){return !!dateParts(value)&&value<=koreaToday()&&(!dateInput.min||value>=dateInput.min);}
  function choose(value){
    if(dateDisabled()||!allowed(value))return;
    dateInput.value=value;validateDate();
    dateInput.dispatchEvent(new Event('input',{bubbles:true}));dateInput.dispatchEvent(new Event('change',{bubbles:true}));closeCalendar(true);
  }
  function renderCalendar(focus=false){
    const parts=dateParts(focusedDate),grid=$('calendarGrid'),today=koreaToday();if(!parts)return;
    $('calendarMonth').textContent=`${parts.year}년 ${parts.month}월`;
    $('calendarSelection').textContent=dateParts(dateInput.value)?`선택: ${dateInput.value}`:'날짜를 선택해 주세요.';
    for(const button of popup.querySelectorAll('[data-month-shift]')){
      const delta=Number(button.dataset.monthShift),next=shiftMonth(focusedDate,delta);
      button.disabled=next.slice(0,7)>today.slice(0,7)||next.slice(0,7)===focusedDate.slice(0,7);
    }
    grid.replaceChildren();const header=document.createElement('div');header.className='calendar-week';header.setAttribute('role','row');
    const weekdays=['일','월','화','수','목','금','토'];
    weekdays.forEach((name,index)=>{const cell=document.createElement('span');cell.className='calendar-weekday';cell.dataset.weekday=index;cell.setAttribute('role','columnheader');cell.setAttribute('aria-label',name+'요일');cell.textContent=name;header.append(cell);});grid.append(header);
    const cells=monthCells(focusedDate);
    for(let week=0;week<6;week++){
      const row=document.createElement('div');row.className='calendar-week';row.setAttribute('role','row');
      for(let index=0;index<7;index++){
        const cell=cells[week*7+index],button=document.createElement('button');button.type='button';button.className='calendar-day';button.dataset.date=cell.iso;button.dataset.weekday=index;
        button.textContent=cell.day;button.setAttribute('role','gridcell');button.setAttribute('aria-selected',String(cell.iso===dateInput.value));button.setAttribute('aria-label',`${cell.iso} ${weekdays[index]}요일${cell.iso===today?' · 오늘':''}`);
        if(cell.iso===today)button.setAttribute('aria-current','date');button.classList.toggle('outside-month',cell.outside);button.disabled=!allowed(cell.iso);button.tabIndex=cell.iso===focusedDate?0:-1;
        button.addEventListener('click',()=>choose(cell.iso));row.append(button);
      }grid.append(row);
    }
    positionCalendar();
    if(focus){const target=grid.querySelector('[tabindex="0"]');target?.focus({preventScroll:true});if(target){const rect=target.getBoundingClientRect(),frame=popup.getBoundingClientRect();if(rect.bottom>frame.bottom-8)popup.scrollTop+=rect.bottom-frame.bottom+8;if(rect.top<frame.top+28)popup.scrollTop+=rect.top-frame.top-28;}}
  }
  function openCalendar(control){
    if(dateDisabled())return;stopRepeat();opener=control;validateDate();
    focusedDate=allowed(dateInput.value)?dateInput.value:koreaToday();popup.hidden=false;popup.scrollTop=0;
    for(const item of [dateInput,dateToggle])item.setAttribute('aria-expanded','true');renderCalendar(true);
  }
  dateToggle.addEventListener('click',()=>popup.hidden?openCalendar(dateToggle):closeCalendar(true));
  dateInput.addEventListener('click',()=>openCalendar(dateInput));
  dateInput.addEventListener('keydown',event=>{if(['ArrowDown','Enter',' '].includes(event.key)){event.preventDefault();openCalendar(dateInput);}else if(event.key==='Escape')closeCalendar(true);});
  for(const type of ['input','change','blur'])dateInput.addEventListener(type,()=>{if(/^\d{8}$/.test(dateInput.value))dateInput.value=dateInput.value.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');validateDate();});
  popup.querySelector('[data-calendar-close]').addEventListener('click',()=>closeCalendar(true));
  $('calendarToday').addEventListener('click',()=>choose(koreaToday()));
  popup.querySelectorAll('[data-month-shift]').forEach(button=>button.addEventListener('click',()=>{
    const next=shiftMonth(focusedDate,Number(button.dataset.monthShift));focusedDate=next>koreaToday()?koreaToday():next;renderCalendar();
    if(button.disabled)$('calendarGrid').querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  }));
  popup.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeCalendar(true);return;}
    const cell=event.target.closest('[data-date]');if(!cell)return;
    const value=cell.dataset.date,parts=dateParts(value);let next;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))next=shiftDate(value,{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key]);
    else if(event.key==='Home')next=shiftDate(value,-utcDate(parts.year,parts.month,parts.day).getUTCDay());
    else if(event.key==='End')next=shiftDate(value,6-utcDate(parts.year,parts.month,parts.day).getUTCDay());
    else if(['PageUp','PageDown'].includes(event.key))next=shiftMonth(value,(event.key==='PageUp'?-1:1)*(event.shiftKey?12:1));
    else return;
    event.preventDefault();if(next>koreaToday())next=koreaToday();if(allowed(next)){focusedDate=next;renderCalendar(true);}
  });
  document.addEventListener('pointerdown',event=>{if(!popup.hidden&&!popup.contains(event.target)&&!dateInput.parentElement.contains(event.target))closeCalendar();});
  document.addEventListener('focusin',event=>{if(!popup.hidden&&!popup.contains(event.target)&&!dateInput.parentElement.contains(event.target))closeCalendar();});
  window.addEventListener('scroll',positionCalendar,{capture:true,passive:true});
  for(const type of ['resize','w95:resize'])window.addEventListener(type,positionCalendar);
  window.visualViewport?.addEventListener('resize',positionCalendar);window.visualViewport?.addEventListener('scroll',positionCalendar);
  window.addEventListener('pagehide',()=>closeCalendar());
  new MutationObserver(()=>{
    refreshSteppers();syncPositions();validateDate();
    if(dateToggle.disabled!==dateDisabled())dateToggle.disabled=dateDisabled();
    if(dateDisabled()){closeCalendar();if(repeatTarget)stopRepeat();}
  }).observe(form,{subtree:true,attributes:true,attributeFilter:['disabled','inert']});
  form.addEventListener('submit',()=>{syncPositions();validateDate();},true);
  refreshSteppers();syncPositions();validateDate();dateToggle.disabled=dateDisabled();
})();
