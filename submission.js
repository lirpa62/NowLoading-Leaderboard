/* 제출과 상태 조회. OCR은 서버에서 실행하며 브라우저의 판독 결과를 신뢰하지 않습니다. */
(() => {
  const base = document.querySelector('meta[name="api-base"]')?.content.replace(/\/$/, '') || '';
  const endpoint = `${base}/api/nowloading`;
  const $ = id => document.getElementById(id);
  const labels = {queued:'자동 판독 대기',processing:'클립 자동 판독 중',review:'관리자 검토 대기',approved:'등재 승인',rejected:'등재 취소·반려'};
  const form = $('recordForm');
  if (!form) {
    const input=$('idInput'),button=$('lookupButton'),output=$('lookupResult');
    if (!input || !button) return;
    let timer;
    async function lookup() {
      clearTimeout(timer);
      const id=Number(input.value);
      if (!Number.isSafeInteger(id) || id<=0) {output.textContent='접수 번호를 확인해 주세요.';return;}
      button.disabled=true;
      output.textContent='처리 상태를 조회하고 있습니다…';
      try {
        const response=await fetch(`${endpoint}/submissions/${id}`,{cache:'no-store',credentials:'omit'});
        const data=await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error || '조회하지 못했습니다.');
        const row=data.entry;
        output.replaceChildren();
        for (const text of [`접수 #${row.id} · ${row.streamerName}`,`${row.kind==='shortcut'?'풍선컵':'명예의 전당'} · ${row.gameTime} · ${row.clearDate}`,
          `${labels[row.status] || row.status}${row.status==='approved'?(row.publishedAt?' · Git 배포 요청 완료':' · 배포 대기'):''}`,row.message]) {
          const p=document.createElement('p');p.textContent=text;output.append(p);
        }
        if (['queued','processing','review'].includes(row.status) || (row.status==='approved'&&!row.publishedAt)) timer=setTimeout(lookup,6000);
      } catch(error) {output.textContent=error.message;}
      finally {button.disabled=false;}
    }
    button.addEventListener('click',lookup);
    input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();lookup();}});
    input.addEventListener('input',()=>clearTimeout(timer));
    const id=new URLSearchParams(location.search).get('id');
    if (id && /^\d+$/.test(id)) {input.value=id;lookup();}
    window.addEventListener('pagehide',()=>clearTimeout(timer));
    return;
  }
  const button=$('submitButton'),status=$('formStatus');
  let token='',widget=null,busy=false,enabled=false,completed=false;
  const update=()=>{button.disabled=!enabled||!token||busy||completed;};
  $('clearDate').value=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  $('isCasual').addEventListener('change',()=>{
    $('isCasual').setCustomValidity($('isCasual').checked?'캐주얼 모드 기록은 등록할 수 없습니다.':'');
  });
  async function initialize() {
    try {
      const response=await fetch(`${endpoint}/config`,{cache:'no-store',credentials:'omit'});
      const config=await response.json();
      if (!config.enabled || !config.siteKey) throw new Error('현재 기록 접수를 준비 중입니다. 잠시 후 다시 확인해 주세요.');
      enabled=true;
      $('recordDetails').disabled=false;
      $('evidenceFields').disabled=false;
      status.textContent='증빙을 입력하고 아래 인증을 완료해 주세요. 자동 판독에는 몇 분이 걸릴 수 있습니다.';
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload=()=>window.turnstile.ready(()=>{
        widget=window.turnstile.render('#captchaBox',{sitekey:config.siteKey,action:'record_submission',language:'ko',
          callback:value=>{token=value;update();},
          'expired-callback':()=>{token='';update();},
          'error-callback':()=>{token='';status.textContent='인증을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';update();},
        });
      });
      script.onerror=()=>{status.textContent='인증을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';};
      document.head.append(script);
    } catch(error) {status.textContent=error.message || '접수 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';}
    update();
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (busy || completed || !enabled || !token || !form.reportValidity()) return;
    const kind=document.querySelector('[name=kind]:checked').value;
    const payload={kind,streamerName:$('streamerName').value.trim(),channelUrl:$('channelUrl').value.trim(),color:$('color').value.trim(),
      gameTime:{hours:Number($('loadingHours').value),minutes:Number($('loadingMinutes').value),seconds:Number($('loadingSeconds').value)},
      clearDate:$('clearDate').value,hasClearBadge:$('hasClearBadge').checked,hasTrueEndingBadge:$('hasTrueEndingBadge').checked,
      isShortcut:kind==='shortcut',isRetry:$('isRetry').checked,isCasual:$('isCasual').checked,
      clipUrl:$('clipUrl').value.trim(),badgeClipUrl:$('badgeClipUrl').value.trim(),vodUrl:$('vodUrl').value.trim(),captchaToken:token};
    busy=true;update();status.textContent='기록을 접수하고 있습니다…';
    try {
      const response=await fetch(`${endpoint}/submissions`,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(payload)});
      const data=await response.json();
      if (!response.ok || !data.ok) throw new Error((data.errors || [data.error || '접수하지 못했습니다.']).join(' '));
      completed=true;form.hidden=true;
      const done=$('submissionDone');done.hidden=false;
      const text=document.createElement('p');text.textContent=`접수 번호는 ${data.id}입니다. 자동 판독 후 등재하거나 관리자 검토로 넘깁니다.`;
      const link=document.createElement('a');link.className='w95-button';link.href=`status.html?id=${data.id}`;link.textContent='처리 상태 확인';
      done.append(text,link);
    } catch(error) {status.textContent=error.message;}
    finally {
      busy=false;token='';
      if(widget!==null) window.turnstile?.reset(widget);
      update();
    }
  });
  initialize();
})();
