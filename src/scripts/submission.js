/* 접수 후 판독·수동 검토·Git 발행 상태를 같은 화면에서 안내합니다. */
(() => {
  const base=document.querySelector('meta[name="api-base"]')?.content.replace(/\/$/,'') || '';
  const endpoint=`${base}/api/nowloading`;
  const $=id=>document.getElementById(id);
  let configPromise,scriptPromise,tracker,trackingContext;
  async function request(path,{body,signal}={}) {
    const response=await fetch(endpoint+path,{method:body?'POST':'GET',credentials:'omit',cache:'no-store',signal,
      ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    const data=await response.json();
    if(!response.ok || !data.ok) {
      const error=new Error((data.errors || [data.error || '서버에 연결하지 못했습니다.']).join(' '));error.status=response.status;throw error;
    }
    return data;
  }
  function config() {
    return configPromise ||= request('/config').then(value=>{
      if(!value.enabled || !value.siteKey) throw new Error('현재 기록 접수를 준비 중입니다. 잠시 후 다시 확인해 주세요.');
      return value;
    });
  }
  async function widget(container,changed,failed) {
    const settings=await config();
    if(!window.turnstile) {
      scriptPromise ||= new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload=resolve;script.onerror=()=>reject(new Error('인증을 불러오지 못했습니다. 새로고침해 주세요.'));
        document.head.append(script);
      });
      await scriptPromise;
    }
    const id=window.turnstile.render(container,{sitekey:settings.siteKey,action:'record_submission',language:'ko',
      size:container.clientWidth<300?'compact':'normal',callback:changed,
      'expired-callback':()=>changed(''),
      'error-callback':()=>{changed('');failed('인증을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');},
    });
    return {reset(){window.turnstile.reset(id);},remove(){window.turnstile.remove(id);}};
  }
  function remembered(id,value) {
    try {
      const key=`nowloading-submission-${id}`;
      if(value) sessionStorage.setItem(key,value);
      return value || sessionStorage.getItem(key) || '';
    }catch{return value || '';}
  }
  function paragraph(text='') {const p=document.createElement('p');p.textContent=text;return p;}
  function progress() {
    const box=document.createElement('div');box.className='submission-progress';
    box.setAttribute('role','progressbar');box.setAttribute('aria-label','제출 처리 중');
    const bar=document.createElement('div');bar.className='w95-progress search-progress';
    const blocks=document.createElement('div');blocks.className='search-progress-blocks';bar.append(blocks);box.append(bar);return box;
  }
  function track(id,root,{evidenceType='',ownerToken='',kind='',manualMessage=''}={}) {
    trackingContext={id,root,evidenceType,ownerToken,kind,manualMessage};
    tracker?.stop();root.hidden=false;root.replaceChildren();root.classList.add('submission-panel');
    const heading=document.createElement('h2'),summary=paragraph(`접수 번호 #${id}`),loading=progress(),message=paragraph(),notice=paragraph();
    const link=document.createElement('a');link.className='w95-button';link.href=`status.html?id=${id}`;link.textContent='접수 번호로 상태 확인';
    heading.textContent=manualMessage?'관리자 수동 판정 대기':kind==='ending'&&evidenceType==='clip'?'진엔딩 클리어 배지를 확인하고 있습니다':evidenceType==='vod'?'관리자 수동 승인 대기':evidenceType==='clip'?'자동 승인 판독 중입니다':'접수 상태를 확인하고 있습니다';
    message.textContent=manualMessage|| (kind==='ending'&&evidenceType==='clip'?'기존 로딩 기록은 유지하고 클립의 배지 3개를 확인합니다.':evidenceType==='vod'?'다시보기만 제출되어 OCR 없이 관리자 수동 승인을 기다립니다.':evidenceType==='clip'?'클립의 로딩 시간과 배지를 확인하고 있습니다. 판독에는 몇 분이 걸릴 수 있습니다.':'접수 번호로 현재 처리 상태를 조회합니다.');
    loading.hidden=Boolean(manualMessage)||evidenceType==='vod';root.append(heading,summary,loading,message,notice,link);
    let timer,controller,stopped=false,supplement,supplementWidget,supplementVersion=0;
    ownerToken=remembered(id,ownerToken);
    function clearSupplement() {
      supplementVersion++;
      supplementWidget?.remove();supplementWidget=null;supplement?.remove();supplement=null;
    }
    async function offerEvidence(row) {
      if(supplement || !row.needsBadgeClip) return;
      if(!ownerToken) {notice.textContent='배지가 보이는 클립 추가는 이 기록을 제출한 브라우저 탭에서 할 수 있습니다. 관리자 수동 승인을 기다릴 수도 있습니다.';return;}
      const version=++supplementVersion;
      supplement=document.createElement('form');supplement.className='evidence-supplement';
      const label=document.createElement('label');label.textContent=row.requiresThreeBadges?'배지 3개가 함께 보이는 진엔딩 클립 추가':row.kind==='shortcut'?'로딩 클리어 배지가 보이는 클립 추가':'본편 클리어 배지가 보이는 클립 추가';
      const input=document.createElement('input');input.type='url';input.required=true;input.className='w95-input';input.setAttribute('aria-label',label.textContent);input.placeholder='https://chzzk.naver.com/clips/...';
      const captcha=document.createElement('div'),feedback=paragraph(),submit=document.createElement('button');
      submit.type='submit';submit.className='w95-button';submit.textContent='클립 추가하고 다시 판독';submit.disabled=true;
      feedback.setAttribute('role','status');
      label.append(input);supplement.append(label,paragraph('같은 스트리머 채널의 클립이어야 합니다. 추가하지 않아도 관리자 검토는 유지됩니다.'),captcha,feedback,submit);root.append(supplement);
      let captchaToken='',sending=false;
      const update=()=>{submit.disabled=!captchaToken || sending;};
      supplement.addEventListener('submit',async event=>{
        event.preventDefault();if(sending || !captchaToken || !input.reportValidity())return;
        sending=true;update();feedback.textContent='추가 클립을 접수하고 있습니다…';
        try {
          await request(`/submissions/${id}/evidence`,{body:{token:ownerToken,badgeClipUrl:input.value.trim(),captchaToken}});
          clearSupplement();heading.textContent='추가 클립 자동 승인 판독 중입니다';loading.hidden=false;message.textContent='추가된 배지 클립과 기존 증빙을 다시 확인하고 있습니다.';
          refresh();
        }catch(error){feedback.textContent=error.message;captchaToken='';supplementWidget?.reset();}
        finally{sending=false;update();}
      });
      try {
        const rendered=await widget(captcha,value=>{captchaToken=value;update();},text=>{feedback.textContent=text;});
        if(version!==supplementVersion || stopped) rendered.remove();else supplementWidget=rendered;
      }catch(error){feedback.textContent=error.message;}
    }
    async function refresh() {
      if(stopped)return;
      clearTimeout(timer);controller?.abort();controller=new AbortController();
      try {
        const {entry:row}=await request(`/submissions/${id}`,{signal:controller.signal});
        if(stopped)return;
        summary.textContent=`접수 #${row.id} · ${row.streamerName} · ${row.kind==='ending'?'진엔딩 클리어 배지 추가':row.kind==='speedrun'?'스피드런':row.kind==='shortcut'?'풍선컵':'명예의 전당'} · ${row.kind==='ending'?'기존 본편 기록 유지':row.gameTime+' · '+row.clearDate}`;
        const waiting=['queued','processing'].includes(row.status),publishing=row.status==='approved'&&!['listed','superseded','unlinked'].includes(row.liveStatus);
        loading.hidden=!waiting&&!publishing;root.setAttribute('aria-busy',String(waiting||publishing));
        if(waiting) {
          heading.textContent=row.kind==='ending'?(row.status==='processing'?'진엔딩 클리어 배지를 확인하고 있습니다':'진엔딩 클리어 배지 확인을 기다리고 있습니다'):row.status==='processing'?'자동 승인 판독 중입니다':'자동 승인 판독을 기다리고 있습니다';
          message.textContent=row.kind==='ending'?'로딩·본편·진엔딩 클리어 배지 3개를 확인하고 있습니다. 기존 로딩 시간은 다시 판독하지 않습니다.':'클립의 로딩 시간과 배지를 확인하고 있습니다. 판독에는 몇 분이 걸릴 수 있습니다.';
        }else if(row.status==='review') {
          heading.textContent='관리자 승인 대기';
          message.textContent=row.message || (row.evidenceType==='vod'?'다시보기만 제출되어 OCR 없이 관리자 수동 승인을 기다립니다.':'자동 확인이 어려워 관리자 검토로 접수했습니다.');
        }else if(row.status==='approved') {
          heading.textContent=row.liveStatus==='listed'?'등재 완료':row.liveStatus==='superseded'?'승인 완료 · 기존 최고 기록 유지':row.publishedAt?'등재 승인 · 배포 요청 완료':'승인 완료 · 리더보드 반영 중';
          message.textContent=row.message || '기록이 승인되었습니다.';
          notice.textContent=row.liveStatus==='listed'?'리더보드에 등재되었습니다. 관리자 사후 확인 결과에 따라 취소될 수 있습니다.':row.liveStatus==='superseded'?'더 빠른 승인 기록이 이미 등재되어 있습니다. 같은 리그에는 가장 빠른 기록이 표시됩니다.':'승인된 기록을 리더보드에 반영하고 있습니다. 반영이 확인되면 등재 완료로 안내합니다.';
          if(row.kind==='ending'){heading.textContent=row.liveStatus==='listed'?'진엔딩 클리어 배지 추가 완료':row.liveStatus==='unlinked'?'본편 기록 확인 필요':'진엔딩 클리어 배지 반영 중';notice.textContent=row.liveStatus==='listed'?'기존 시간·클리어 날짜·순위는 유지하고 진엔딩 클리어 배지를 추가했습니다.':row.liveStatus==='unlinked'?'등재된 본편 기록이 없어 배지를 표시하지 못했습니다. 관리자 확인이 필요합니다.':'기존 본편 기록에 진엔딩 클리어 배지를 반영하고 있습니다.';}
        }else {heading.textContent='등재 취소·반려';message.textContent=row.message || '관리자가 처리했습니다.';}
        if(row.status==='review' && row.needsBadgeClip) offerEvidence(row);
        else if(supplement) clearSupplement();
        if(waiting || publishing || row.status==='review') timer=setTimeout(refresh,row.status==='review'?15000:4000);
      }catch(error){
        if(stopped || error.name==='AbortError')return;
        if(error.status===404){loading.hidden=true;heading.textContent='접수 번호를 확인해 주세요';message.textContent=error.message;return;}
        notice.textContent=`접수는 완료되었습니다. 상태 조회 연결이 원활하지 않아 다시 확인합니다. ${error.message}`;
        timer=setTimeout(refresh,10000);
      }
    }
    tracker={refresh,stop(){stopped=true;clearTimeout(timer);controller?.abort();clearSupplement();}};
    refresh();return tracker;
  }
  window.addEventListener('pagehide',()=>tracker?.stop());
  window.addEventListener('pageshow',event=>{
    if(event.persisted && trackingContext){const {id,root,...options}=trackingContext;track(id,root,options);}
  });
  const form=$('recordForm');
  if(!form) {
    const input=$('idInput'),button=$('lookupButton'),output=$('lookupResult');
    if(!input || !button)return;
    function lookup() {
      const id=Number(input.value);
      if(!Number.isSafeInteger(id)||id<=0){tracker?.stop();output.textContent='접수 번호를 확인해 주세요.';return;}
      track(id,output);
    }
    button.addEventListener('click',lookup);
    input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();lookup();}});
    input.addEventListener('input',()=>{tracker?.stop();trackingContext=null;});
    const id=new URLSearchParams(location.search).get('id');if(id&&/^\d+$/.test(id)){input.value=id;lookup();}
    return;
  }
  const button=$('submitButton'),status=$('formStatus');
  let captchaToken='',captchaWidget,busy=false,enabled=false,completed=false;
  const channelInput=$('channelUrl'),channelPanel=$('channelEligibility');
  let channelState='empty',checkedChannelId='',channelBlocked=false,channelVersion=0,channelTimer,channelController;
  let previousRun=null,runState='idle',runVersion=0,runController;
  let endingState='idle',baseRecord=null,endingVersion=0,endingController;
  let shortcutState='idle',previousShortcut=null,shortcutVersion=0,shortcutController;
  const wantsEnding=()=>document.querySelector('[name=kind]:checked')?.value==='record'&&$('hasTrueEndingBadge').checked;
  const badgeOnly=()=>wantsEnding()&&endingState==='ready'&&!!baseRecord;
  const endingAllowed=()=>!wantsEnding()||(endingState==='ready'&&(!badgeOnly()||!baseRecord.hasTrueEndingBadge));
  const isSpeedrun=()=>document.querySelector('[name=kind]:checked')?.value==='speedrun';
  const recordSeconds=()=>Number($('loadingHours').value)*3600+Number($('loadingMinutes').value)*60+Number($('loadingSeconds').value);
  const runTicks=()=>recordSeconds()*100+Number($('runHundredths').value);
  const runAllowed=()=>!isSpeedrun()||(runState==='ready'&&runTicks()>0&&(!previousRun||runTicks()<previousRun.centiseconds));
  const wantsRetry=()=>document.querySelector('[name=kind]:checked')?.value==='record'&&$('isRetry').checked&&!badgeOnly();
  const retryAllowed=()=>!wantsRetry()||(shortcutState==='ready'&&previousShortcut&&recordSeconds()>0);
  function applyTimeValidity() {
    let error='';
    if(isSpeedrun()&&runState==='ready'&&previousRun&&runTicks()>=previousRun.centiseconds)error=`이전 스피드런 ${previousRun.gameTime}보다 짧은 기록만 등록할 수 있습니다.`;
    if(wantsRetry()&&shortcutState==='ready'&&!previousShortcut)error='같은 채널의 승인된 풍선컵 기록이 먼저 필요합니다.';
    $('loadingSeconds').setCustomValidity(error);
  }
  const channelId=()=>/^https:\/\/chzzk\.naver\.com\/([a-f0-9]{32})\/?(?:[?#].*)?$/i.exec(channelInput.value.trim())?.[1].toLowerCase();
  const channelLocked=()=>!['empty','eligible'].includes(channelState);
  const update=()=>{
    const locked=channelLocked();
    button.disabled=!enabled||!captchaToken||busy||completed||channelState!=='eligible'||!runAllowed()||!endingAllowed()||!retryAllowed();
    $('recordKind').disabled=locked;$('recordKind').inert=locked;
    $('streamerName').disabled=locked;for(const id of ['color','colorPicker'])$(id).disabled=locked||badgeOnly();
    for(const id of ['recordDetails','evidenceFields']){$(id).disabled=!enabled||locked;$(id).inert=!enabled||locked;}
    $('captchaBox').inert=locked;$('captchaBox').setAttribute('aria-disabled',String(locked));
  };
  function channelFeedback(state,title='',message='') {
    channelState=state;
    channelPanel.hidden=state==='empty';
    channelPanel.classList.toggle('is-error',['blocked','error','invalid'].includes(state));
    $('channelEligibilityTitle').textContent=title;$('channelEligibilityMessage').textContent=message;
    $('channelEligibilityProgress').hidden=state==='eligible';
    $('retryChannelEligibility').hidden=state!=='error';
    channelInput.setCustomValidity(['blocked','error','invalid'].includes(state)?message:'');
    channelInput.setAttribute('aria-busy',String(state==='pending'));
    update();
    queueRunLookup();queueEndingLookup();
    document.dispatchEvent(new CustomEvent('channel:eligibility',{detail:{locked:channelLocked()}}));
  }
  function cancelChannelCheck() {
    channelVersion++;clearTimeout(channelTimer);channelController?.abort();channelController=null;
  }
  async function checkChannel(id,version) {
    if(version!==channelVersion)return;
    const controller=new AbortController();channelController=controller;
    const timeout=setTimeout(()=>controller.abort(),12000);
    try {
      const response=await fetch(`${base}/api/channel?${new URLSearchParams({url:`https://chzzk.naver.com/${id}`})}`,{credentials:'omit',signal:controller.signal});
      const data=await response.json();
      if(version!==channelVersion)return;
      const channel=data.channel;
      if(!response.ok||!data.ok||channel?.channelId?.toLowerCase()!==id||!Number.isFinite(channel.followerCount))throw new Error('channel_unavailable');
      if(channel.followerCount<3000) {
        channelBlocked=true;
        channelFeedback('blocked','팔로워 조건을 충족하지 않습니다',`${channel.channelName} · 팔로워 ${channel.followerCount.toLocaleString('ko-KR')}명. 세 리그 모두 3,000명 이상이어야 합니다. 치지직 채널 주소를 모두 지운 뒤 다른 스트리머를 선택해 주세요.`);
      }else {
        checkedChannelId=id;
        channelFeedback('eligible','팔로워 조건 확인 완료',`${channel.channelName} · 팔로워 ${channel.followerCount.toLocaleString('ko-KR')}명. 기록을 입력할 수 있습니다.`);
      }
    }catch(error){
      if(version!==channelVersion)return;
      channelFeedback('error','팔로워 수를 확인하지 못했습니다','잠시 후 다시 확인하거나 치지직 채널 주소를 지운 뒤 다시 입력해 주세요. 확인 전에는 제출할 수 없습니다.');
    }finally{clearTimeout(timeout);if(channelController===controller)channelController=null;}
  }
  function queueChannelCheck() {
    cancelChannelCheck();checkedChannelId='';
    if(!channelInput.value.trim()) {channelBlocked=false;channelFeedback('empty');return;}
    if(channelBlocked) {update();return;}
    const id=channelId();
    if(!id) {channelFeedback('invalid','치지직 채널 주소를 확인해 주세요','채널 주소를 완성하거나 모두 지우면 다른 항목을 입력할 수 있습니다.');return;}
    channelFeedback('pending','팔로워 조건을 확인하고 있습니다…','입력한 채널의 팔로워 수를 확인할 때까지 잠시 기다려 주세요.');
    const version=channelVersion;channelTimer=setTimeout(()=>checkChannel(id,version),300);
  }
  channelInput.addEventListener('input',queueChannelCheck);
  document.addEventListener('streamer:selected',queueChannelCheck);
  $('retryChannelEligibility').addEventListener('click',queueChannelCheck);
  window.addEventListener('pagehide',cancelChannelCheck);
  window.addEventListener('pageshow',()=>{if(!completed)queueChannelCheck();});
  function validateRunTime() {
    const notFaster=isSpeedrun()&&runState==='ready'&&previousRun&&runTicks()>=previousRun.centiseconds;
    applyTimeValidity();
    $('previousSpeedrun').classList.toggle('is-error',Boolean(notFaster)||runState==='error');
    if(isSpeedrun()&&runState==='ready')$('previousSpeedrun').textContent=previousRun
      ?`이전 승인 스피드런: ${previousRun.gameTime} · ${previousRun.clearDate}\n${notFaster?'이전보다 시간이 줄어야 등록할 수 있습니다.':'이전보다 짧은 기록만 등록할 수 있습니다.'}`
      :'첫 스피드런 등록입니다. 관리자가 전체 다시보기를 확인합니다.';
    update();
  }
  async function queueRunLookup() {
    const version=++runVersion;runController?.abort();runController=null;previousRun=null;runState='idle';
    $('loadingSeconds').setCustomValidity('');$('previousSpeedrun').hidden=!isSpeedrun();$('retrySpeedrunCheck').hidden=true;
    if(!isSpeedrun()){update();return;}
    $('previousSpeedrun').classList.remove('is-error');
    if(channelState!=='eligible'){$('previousSpeedrun').textContent='스트리머를 선택하면 이전 스피드런 기록을 확인합니다.';update();return;}
    runState='pending';$('previousSpeedrun').textContent='이전 스피드런 기록을 확인하고 있습니다…';update();
    const controller=new AbortController();runController=controller;const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const data=await request('/speedrun/'+checkedChannelId,{signal:controller.signal});
      if(version!==runVersion)return;
      if(data.best&&(!Number.isSafeInteger(data.best.centiseconds)||data.best.centiseconds<=0))throw new Error('이전 기록을 확인하지 못했습니다.');
      previousRun=data.best || null;runState='ready';validateRunTime();
    }catch(error){
      if(version!==runVersion)return;
      runState='error';$('previousSpeedrun').textContent='이전 스피드런을 확인하지 못했습니다. 다시 확인한 뒤 제출해 주세요.';$('previousSpeedrun').classList.add('is-error');$('retrySpeedrunCheck').hidden=false;update();
    }finally{clearTimeout(timeout);if(runController===controller)runController=null;}
  }
  document.querySelectorAll('[name=kind]').forEach(radio=>radio.addEventListener('change',queueRunLookup));
  for(const id of ['loadingHours','loadingMinutes','loadingSeconds','runHundredths'])$(id).addEventListener('input',validateRunTime);
  $('retrySpeedrunCheck').addEventListener('click',queueRunLookup);
  window.addEventListener('pagehide',()=>{runVersion++;runController?.abort();});
  function validateRetryTime() {
    const rejected=wantsRetry()&&shortcutState==='ready'&&!previousShortcut;
    $('retryRecordInfo').classList.toggle('is-error',Boolean(rejected)||shortcutState==='error');
    if(wantsRetry()&&shortcutState==='ready')$('retryBaseStatus').textContent=previousShortcut
      ?`승인된 풍선컵: ${previousShortcut.gameTime} · ${previousShortcut.clearDate}\n${recordSeconds()<=0?'로딩 시간을 입력해 주세요.':recordSeconds()<=previousShortcut.seconds?'같거나 짧은 시간도 접수할 수 있으며, 관리자 수동 판정으로 진행합니다.':'더 긴 시간은 클립의 로딩 시간과 본편 클리어 배지를 자동 검증합니다.'}`
      :'같은 채널의 승인된 풍선컵 기록이 먼저 필요합니다.';
    applyTimeValidity();update();
  }
  async function queueShortcutLookup() {
    const version=++shortcutVersion;shortcutController?.abort();shortcutController=null;previousShortcut=null;shortcutState='idle';
    $('retryRecordInfo').hidden=!wantsRetry();$('retryShortcutCheck').hidden=true;
    $('retryRecordInfo').classList.remove('is-error');$('retryRecordInfo').setAttribute('aria-busy','false');
    applyTimeValidity();
    if(!wantsRetry()){update();return;}
    if(channelState!=='eligible'){$('retryBaseStatus').textContent='스트리머를 선택하면 승인된 풍선컵 기록을 확인합니다.';update();return;}
    const id=checkedChannelId;shortcutState='pending';$('retryBaseStatus').textContent='승인된 풍선컵 기록을 확인하고 있습니다…';$('retryRecordInfo').setAttribute('aria-busy','true');update();
    const controller=new AbortController();shortcutController=controller;const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const data=await request('/shortcut/'+id,{signal:controller.signal});
      if(version!==shortcutVersion)return;
      if(data.best&&(!Number.isSafeInteger(data.best.id)||data.best.id<=0||data.best.channelId!==id||!Number.isInteger(data.best.seconds)||data.best.seconds<=0))throw new Error('shortcut_unavailable');
      previousShortcut=data.best || null;shortcutState='ready';validateRetryTime();
    }catch(error){
      if(version!==shortcutVersion)return;
      shortcutState='error';$('retryBaseStatus').textContent='풍선컵 기록을 확인하지 못했습니다. 다시 확인한 뒤 제출해 주세요.';$('retryRecordInfo').classList.add('is-error');$('retryShortcutCheck').hidden=false;update();
    }finally{clearTimeout(timeout);if(shortcutController===controller){shortcutController=null;$('retryRecordInfo').setAttribute('aria-busy','false');}}
  }
  $('isRetry').addEventListener('change',queueShortcutLookup);
  $('retryShortcutCheck').addEventListener('click',queueShortcutLookup);
  for(const id of ['loadingHours','loadingMinutes','loadingSeconds'])$(id).addEventListener('input',validateRetryTime);
  window.addEventListener('pagehide',()=>{shortcutVersion++;shortcutController?.abort();});
  function syncEndingChoice() {
    $('recordForm').dataset.endingOnly=String(badgeOnly());window.RecordFormConditions?.sync();
    queueShortcutLookup();
    $('endingUpdateOptions').hidden=!wantsEnding();
    if(wantsEnding()&&endingState==='ready'){
      $('endingBaseStatus').textContent=baseRecord?`기존 본편 기록: ${baseRecord.gameTime} · ${baseRecord.clearDate}\n${baseRecord.hasTrueEndingBadge?'진엔딩 클리어 배지가 이미 등재되어 있습니다.':'진엔딩 클리어 배지만 추가합니다. 기존 시간·날짜·순위는 유지합니다.'}`:'아직 승인된 본편 기록이 없습니다. 먼저 기록을 만들 수 있도록 로딩 시간·날짜와 본편 결과 증빙을 함께 입력해 주세요.';
      $('endingUpdateOptions').classList.toggle('is-error',badgeOnly()&&baseRecord.hasTrueEndingBadge);
    }
    update();
  }
  async function queueEndingLookup() {
    const version=++endingVersion;endingController?.abort();endingController=null;baseRecord=null;endingState='idle';
    $('retryEndingCheck').hidden=true;$('endingUpdateOptions').classList.remove('is-error');
    $('recordForm').dataset.endingOnly='false';window.RecordFormConditions?.sync();
    if(!wantsEnding()){syncEndingChoice();return;}
    $('endingUpdateOptions').hidden=false;
    if(channelState!=='eligible'){$('endingBaseStatus').textContent='스트리머를 선택하면 기존 본편 기록을 확인합니다.';syncEndingChoice();return;}
    endingState='pending';$('endingBaseStatus').textContent='기존 본편 승인 기록을 확인하고 있습니다…';syncEndingChoice();
    const controller=new AbortController();endingController=controller;const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const data=await request('/completion/'+checkedChannelId,{signal:controller.signal});
      if(version!==endingVersion)return;
      if(data.base&&(!Number.isSafeInteger(data.base.id)||data.base.channelId!==checkedChannelId))throw new Error('base_unavailable');
      baseRecord=data.base || null;endingState='ready';syncEndingChoice();
    }catch(error){
      if(version!==endingVersion)return;
      endingState='error';$('endingBaseStatus').textContent='기존 본편 기록을 확인하지 못했습니다. 다시 확인한 뒤 제출해 주세요.';$('endingUpdateOptions').classList.add('is-error');$('retryEndingCheck').hidden=false;syncEndingChoice();
    }finally{clearTimeout(timeout);if(endingController===controller)endingController=null;}
  }
  $('hasTrueEndingBadge').addEventListener('change',queueEndingLookup);
  document.querySelectorAll('[name=kind]').forEach(radio=>radio.addEventListener('change',queueEndingLookup));
  $('retryEndingCheck').addEventListener('click',queueEndingLookup);
  window.addEventListener('pagehide',()=>{endingVersion++;endingController?.abort();});
  $('clearDate').value=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const casual=$('isCasual'),modeDialog=$('casualModeDialog');
  let modeTimer,modeCountdown;
  const stopModeTimers=()=>{clearTimeout(modeTimer);clearInterval(modeCountdown);};
  function showModeMessage() {
    stopModeTimers();const until=Date.now()+5000;
    const tick=()=>{const seconds=Math.max(0,Math.ceil((until-Date.now())/1000)),timer=$('casualModeCountdown');timer.textContent=`Timeout ${seconds}`;timer.setAttribute('aria-label',`자동 닫힘까지 ${seconds}초`);};
    tick();modeDialog.showModal();
    modeCountdown=setInterval(tick,250);modeTimer=setTimeout(()=>modeDialog.close(),5000);
  }
  casual.addEventListener('change',()=>{
    casual.setCustomValidity(casual.checked?'캐주얼 모드 기록은 등록할 수 없습니다. 클래식 모드로 진행해 주세요.':'');
    if(casual.checked)showModeMessage();
  });
  modeDialog.addEventListener('close',()=>{stopModeTimers();casual.checked=false;casual.setCustomValidity('');});
  $('closeCasualMode').addEventListener('click',()=>modeDialog.close());
  window.addEventListener('pagehide',()=>{stopModeTimers();if(modeDialog.open)modeDialog.close();});
  for(const id of ['loadingHours','loadingMinutes','loadingSeconds','runHundredths',...Array.from(document.querySelectorAll('[data-vod-unit]'),input=>input.id)]) {
    const input=$(id);input.inputMode='numeric';
    input.addEventListener('focus',()=>{if(input.value==='0')input.value='';else input.select();});
    input.addEventListener('blur',()=>{if(!input.value&&!input.validity.badInput)input.value='0';});
    input.addEventListener('input',()=>{if(/^\d+$/.test(input.value))input.value=input.value.replace(/^0+(?=\d)/,'');});
  }
  async function initialize() {
    try {
      await config();enabled=true;update();
      status.textContent='입력을 마치고 인증을 완료하면 제출할 수 있습니다.';
      captchaWidget=await widget($('captchaBox'),value=>{captchaToken=value;update();},text=>{status.textContent=text;});
    }catch(error){status.textContent=error.message;status.classList.add('is-error');window.FormFeedback?.serverError(error.message);}
    update();
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(channelState!=='eligible'||checkedChannelId!==channelId()){if(!channelLocked())queueChannelCheck();return;}
    if(busy || completed || !enabled || !captchaToken || !runAllowed() || !endingAllowed() || !retryAllowed() || !form.reportValidity())return;
    const kind=badgeOnly()?'ending':document.querySelector('[name=kind]:checked').value;
    const payload={kind,streamerName:$('streamerName').value.trim(),channelUrl:$('channelUrl').value.trim(),color:$('color').value.trim(),
      gameTime:{hours:Number($('loadingHours').value),minutes:Number($('loadingMinutes').value),seconds:Number($('loadingSeconds').value),...(isSpeedrun()?{hundredths:Number($('runHundredths').value)}:{})},
      clearDate:$('clearDate').value,hasClearBadge:kind==='ending'||kind==='speedrun'||kind==='record'&&$('hasClearBadge').checked,hasTrueEndingBadge:kind==='ending'||kind==='record'&&$('hasTrueEndingBadge').checked,
      isShortcut:kind==='shortcut',isRetry:kind==='record'&&$('isRetry').checked,isCasual:kind!=='speedrun'&&$('isCasual').checked,
      clipUrl:isSpeedrun()?'':$('clipUrl').value.trim(),badgeClipUrl:isSpeedrun()?'':$('badgeClipUrl').value.trim(),vodUrl:$('vodUrl').value.trim(),...(isSpeedrun()?{vodStart:$('vodStart').value.trim(),vodEnd:$('vodEnd').value.trim()}:{}),...(badgeOnly()?{baseEntryId:baseRecord.id}:{}),captchaToken};
    status.classList.remove('is-error');busy=true;update();button.textContent='접수 중…';status.textContent='기록을 접수하고 있습니다…';
    try {
      const data=await request('/submissions',{body:payload});
      completed=true;form.hidden=true;
      remembered(data.id,data.token);
      track(data.id,$('submissionDone'),{kind:payload.kind,ownerToken:data.token,evidenceType:payload.clipUrl||payload.badgeClipUrl?'clip':'vod',manualMessage:data.status==='review'?(data.message||'관리자가 제출한 기록과 증빙을 확인합니다.'):''});
    }catch(error){status.textContent=error.message;status.classList.add('is-error');window.FormFeedback?.serverError(error.message);if(isSpeedrun()&&error.status===409)queueRunLookup();if(wantsEnding()&&error.status===409)queueEndingLookup();if(wantsRetry()&&error.status===409)queueShortcutLookup();}
    finally {
      busy=false;captchaToken='';
      if(completed)captchaWidget?.remove();else captchaWidget?.reset();
      button.textContent='제출하기';update();
    }
  });
  queueChannelCheck();initialize();
})();
