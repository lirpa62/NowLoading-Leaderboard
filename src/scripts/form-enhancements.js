/* 이전 이름 색상, 클립 소유 채널 확인 및 입력 피드백. */
(() => {
  const form=document.getElementById('recordForm');if(!form)return;
  const $=id=>document.getElementById(id),base=document.querySelector('meta[name="api-base"]').content.replace(/\/$/,'');
  const coreTimeIds=['loadingHours','loadingMinutes','loadingSeconds'],timeIds=[...coreTimeIds,'runHundredths'],evidenceIds=['clipUrl','badgeClipUrl','vodUrl'];
  const vodTimeIds=Array.from(form.querySelectorAll('[data-vod-unit]'),input=>input.id);
  const fields=[...form.querySelectorAll('.w95-input')],touched=new Set(),previews=new Map();let colorVersion=0,lastAutoColor='';
  const channelId=()=>/^https:\/\/chzzk\.naver\.com\/([a-f0-9]{32})\/?(?:[?#].*)?$/i.exec($('channelUrl').value.trim())?.[1].toLowerCase();
  const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  $('clearDate').max=today();
  const speedrun=()=>document.querySelector('[name=kind]:checked')?.value==='speedrun';
  const total=()=>coreTimeIds.reduce((sum,id,i)=>sum+Number($(id).value||0)*[3600,60,1][i],0)+(speedrun()?Number($('runHundredths').value||0)/100:0);
  function runVod(value) {
    try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(
      (u.hostname==='chzzk.naver.com'&&/^\/video\/\d+\/?$/.test(u.pathname))||
      (['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&((u.pathname==='/watch'&&/^[\w-]{11}$/.test(u.searchParams.get('v')||''))||/^\/(?:live|embed)\/[\w-]{11}\/?$/.test(u.pathname)))||
      (u.hostname==='youtu.be'&&/^\/[\w-]{11}\/?$/.test(u.pathname)));}catch{return false;}
  }
  const stamp=value=>{const m=/^(\d{1,4}):([0-5]\d):([0-5]\d)(?:\.(\d{1,2}))?$/.exec(value);return m?(+m[1]*3600+ +m[2]*60+ +m[3])*100+Number((m[4]||'').padEnd(2,'0')):null;};
  function errorText(input) {
    if(input.matches(':disabled'))return '';
    const id=input.id,value=input.value.trim();
    if(id==='streamerName')return value?'':'스트리머 이름을 입력해 주세요.';
    if(id==='channelUrl')return input.validity.customError?input.validationMessage:channelId()?'':'치지직 채널 주소를 확인해 주세요.';
    if(id==='color')return !value||/^#[a-f0-9]{6}$/i.test(value)?'':'색상은 #을 포함한 6자리 코드로 입력해 주세요.';
    if(timeIds.includes(id)&&input.validity.customError)return input.validationMessage;
    if(vodTimeIds.includes(id)){const a=stamp($('vodStart').value.trim()),b=stamp($('vodEnd').value.trim());return a!==null&&b!==null&&b>a&&input.validity.valid?'':'다시보기 시작·종료 시간을 올바르게 입력하고 종료를 시작보다 늦게 지정해 주세요.';}
    if(timeIds.includes(id))return total()>0&&input.validity.valid?'':`${speedrun()?'클리어':'로딩'} 시간은 0초보다 커야 합니다. 분·초는 0~59, 소수점은 0~99로 입력해 주세요.`;
    if(id==='clearDate')return window.RecordFormInputs.dateParts(value)&&value<=today()&&input.validity.valid?'':'클리어 날짜를 오늘 또는 이전 날짜로 입력해 주세요.';
    if(evidenceIds.includes(id)) {
      if(speedrun()&&id==='vodUrl'&&!value)return '스피드런은 전체 다시보기 증빙이 필요합니다.';
      if(!evidenceIds.some(key=>!$(key).matches(':disabled')&&$(key).value.trim()))return '클립 또는 다시보기 증빙이 필요합니다.';
      if(!value)return '';
      if(id!=='vodUrl'&&!/^https:\/\/chzzk\.naver\.com\/clips\/[A-Za-z0-9_-]{5,80}\/?(?:[?#].*)?$/i.test(value))return '치지직 클립 주소를 확인해 주세요.';
      if(id==='vodUrl'&&!speedrun()&&!/^https:\/\/(?:chzzk\.naver\.com\/video\/\d+|(?:www\.)?youtube\.com\/watch\?|youtu\.be\/)/i.test(value))return '치지직 또는 유튜브 다시보기 주소를 확인해 주세요.';
      if(previews.get(id)?.mismatch)return '선택한 스트리머와 클립의 채널 주인이 다릅니다.';
      if(id==='vodUrl'&&speedrun()&&!runVod(value))return '치지직 또는 유튜브 전체 다시보기 주소를 확인해 주세요.';
      return input.validity.typeMismatch?'올바른 증빙 주소를 입력해 주세요.':'';
    }
    return '';
  }
  function message(input) {
    const errorId=timeIds.includes(input.id)?'loadingTimeError':input.dataset.vodUnit?input.dataset.vodUnit+'Error':input.id+'Error';let node=document.getElementById(errorId);
    if(!node){node=document.createElement('p');node.id=errorId;node.className='field-error';node.setAttribute('aria-live','polite');const group=input.closest('.time-row,.color-row,.suggest-wrap,.date-picker-field');if(group)group.after(node);else input.after(node);
      }
    const ids=new Set((input.getAttribute('aria-describedby')||'').split(' ').filter(Boolean));ids.add(node.id);input.setAttribute('aria-describedby',[...ids].join(' '));
    return node;
  }
  function paint(input,{force=false,neutral=false}={}) {
    if(neutral||input.matches(':disabled')){input.classList.remove('is-invalid','is-valid');input.removeAttribute('aria-invalid');message(input).textContent='';return;}
    const error=errorText(input),showError=Boolean(error&&(force||touched.has(input.id))&&(force||document.activeElement!==input));
    input.classList.toggle('is-invalid',showError);input.classList.toggle('is-valid',!error&&!!input.value.trim());
    if(showError)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');
    // 채널 조건 안내는 전용 패널에 표시해 같은 문구와 버튼 위치 변동을 줄입니다.
    message(input).textContent=showError&&!(input.id==='channelUrl'&&input.validity.customError)?error:'';
  }
  function refreshGroup(input) {const ids=timeIds.includes(input.id)?timeIds:evidenceIds.includes(input.id)?evidenceIds:vodTimeIds.includes(input.id)?vodTimeIds:[input.id];ids.forEach(id=>paint($(id)));}
  fields.forEach(input=>{
    input.addEventListener('focus',()=>paint(input,{neutral:true}));
    input.addEventListener('input',()=>{refreshGroup(input);if($('formStatus').classList.contains('is-error')){$('formStatus').textContent='입력을 수정한 뒤 다시 제출해 주세요.';$('formStatus').classList.remove('is-error');}});
    input.addEventListener('blur',event=>{touched.add(input.id);if(event.relatedTarget!==$('submitButton'))refreshGroup(input);});
    input.addEventListener('invalid',()=>{touched.add(input.id);paint(input,{force:true});$('formStatus').textContent=errorText(input)||'필수 항목을 확인해 주세요.';$('formStatus').classList.add('is-error');});
  });
  $('colorPicker').addEventListener('input',()=>{colorVersion++;paint($('color'));});$('color').addEventListener('input',()=>{colorVersion++;});
  document.addEventListener('streamer:selected',async event=>{
    const version=++colorVersion,id=event.detail.channelId;if($('color').value===lastAutoColor){$('color').value='';lastAutoColor='';}const previous=$('color').value;
    paint($('streamerName'));paint($('channelUrl'));updateOwners();
    try {
      const response=await fetch(`${base}/api/nowloading/legacy/${id}`,{credentials:'omit',signal:AbortSignal.timeout(8000)}),data=await response.json();
      const color=data.records?.map(row=>row.color).find(value=>/^#[a-f0-9]{6}$/i.test(value));
      if(!response.ok||!color||version!==colorVersion||channelId()!==id.toLowerCase()||$('color').value!==previous)return;
      $('color').value=color.toUpperCase();lastAutoColor=$('color').value;$('colorPicker').value=color;paint($('color'));
    }catch{/* 이전 기록 조회 실패는 새 기록 입력을 막지 않습니다. */}
  });
  function safeThumbnail(value) {try{const u=new URL(value);return u.protocol==='https:'&&/(^|\.)(pstatic\.net|naver\.net|naver\.com|ytimg\.com)$/.test(u.hostname)?u.href:null;}catch{return null;}}
  function owner(state) {
    if(!state.evidence)return;
    const selected=channelId(),actual=state.evidence.channelId?.toLowerCase();state.mismatch=Boolean(selected&&actual&&selected!==actual);
    state.owner.textContent=state.mismatch?'선택한 스트리머와 클립의 채널 주인이 다릅니다.':selected&&actual?'선택한 스트리머의 클립입니다.':'스트리머를 선택하면 클립의 채널을 비교합니다.';
    state.owner.className=state.mismatch?'is-error':selected&&actual?'is-success':'hint';paint(state.input,{force:state.mismatch});
  }
  function updateOwners(){previews.forEach(owner);}
  $('channelUrl').addEventListener('input',()=>{colorVersion++;updateOwners();});
  document.addEventListener('channel:eligibility',()=>paint($('channelUrl')));
  $('streamerName').addEventListener('input',()=>{colorVersion++;paint($('channelUrl'));updateOwners();});
  for(const id of ['clipUrl','badgeClipUrl']) {
    const input=$(id),box=document.createElement('div');box.className='clip-preview';box.hidden=true;input.after(box);
    const state={input,box,version:0,timer:null,controller:null,evidence:null,mismatch:false,owner:null};previews.set(id,state);
    async function preview(version) {
      const value=input.value.trim();if(!value||errorText(input))return;
      state.controller=new AbortController();box.hidden=false;box.textContent='클립 정보를 확인하고 있습니다…';
      try {
        const response=await fetch(`${base}/api/evidence?${new URLSearchParams({url:value})}`,{credentials:'omit',signal:state.controller.signal}),data=await response.json();
        if(version!==state.version)return;
        if(!response.ok||!data.ok||!data.evidence?.ok)throw new Error('preview');
        const evidence=data.evidence;state.evidence=evidence;box.replaceChildren();const imageUrl=safeThumbnail(evidence.thumbnailUrl);
        if(imageUrl){const img=document.createElement('img');img.src=imageUrl;img.alt='클립 미리보기';img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove(),{once:true});box.append(img);}
        const text=document.createElement('div');text.className='preview-text';const title=document.createElement('strong'),channel=document.createElement('p'),ownerText=document.createElement('p');
        title.textContent=evidence.title||'치지직 클립';channel.textContent=evidence.channelName||'채널 정보 확인됨';text.append(title,channel,ownerText);box.append(text);state.owner=ownerText;owner(state);
      }catch(error){if(version!==state.version||error.name==='AbortError')return;box.textContent='클립 미리보기를 불러오지 못했습니다. 주소를 확인해 주세요. 제출 시 서버에서 다시 확인합니다.';}
    }
    input.addEventListener('input',()=>{clearTimeout(state.timer);state.controller?.abort();state.version++;state.evidence=null;state.mismatch=false;box.hidden=true;paint(input);const version=state.version;state.timer=setTimeout(()=>preview(version),500);});
    input.addEventListener('blur',()=>{if(input.value.trim()&&!state.evidence){clearTimeout(state.timer);preview(state.version);}});
  }
  form.addEventListener('submit',event=>{
    const invalid=fields.filter(input=>!input.matches(':disabled')&&errorText(input));
    if(!invalid.length)return;
    event.preventDefault();event.stopImmediatePropagation();invalid.forEach(input=>{touched.add(input.id);paint(input,{force:true});});
    $('formStatus').textContent=[...new Set(invalid.map(errorText))].join(' ');$('formStatus').classList.add('is-error');invalid[0].scrollIntoView({block:'center',behavior:'auto'});
  },true);
  fields.forEach(input=>paint(input));
  new MutationObserver(()=>fields.forEach(input=>paint(input))).observe(form,{subtree:true,attributes:true,attributeFilter:['disabled']});
  window.FormFeedback={serverError(text){
    let ids=[];if(/다시보기.*(?:시간|시작|종료)|시작.*종료/.test(text))ids.push(...vodTimeIds);else if(/시간/.test(text))ids.push(...timeIds);if(/증빙|클립|다시보기/.test(text))ids.push(...evidenceIds.filter(id=>$(id).value||id==='clipUrl'));if(/채널|팔로워/.test(text))ids.push('channelUrl');if(/이름/.test(text))ids.push('streamerName');if(/날짜/.test(text))ids.push('clearDate');if(/색상/.test(text))ids.push('color');
    for(const id of new Set(ids)){const input=$(id);input.classList.remove('is-valid');input.classList.add('is-invalid');input.setAttribute('aria-invalid','true');message(input).textContent=text;}
  }};
})();
