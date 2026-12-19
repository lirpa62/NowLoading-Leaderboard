/* 스트리머 검색과 리그별 폼 조건 */

(() => {
  const input = document.getElementById("streamerName");
  if (!input) return; // 상태 조회 페이지에서도 이 파일을 사용합니다.
  const list = document.getElementById("nameSuggest");
  const status = document.getElementById("nameSearchStatus");
  const loading = document.getElementById("nameSearchLoading");
  const channelUrl = document.getElementById("channelUrl");
  const apiBase = document.querySelector('meta[name="api-base"]')?.content.replace(/\/$/, "");
  const cache = new Map();
  let rows = [];
  let activeIndex = -1;
  let timer;
  let controller;
  let version = 0;
  let composing = false;
  let selectedUrl = "";
  let selectedChannel = null;
  let retryAt = 0;
  let suggestionGesture = null;
  document.body.append(list);
  list.classList.add("suggest-floating");

  function positionSuggestions() {
    if (list.hidden || suggestionGesture) return;
    const rect=input.getBoundingClientRect();
    const area=input.closest(".w95-group-content")?.getBoundingClientRect();
    const viewport=window.visualViewport,top=viewport?.offsetTop||0,bottom=top+(viewport?.height||innerHeight);
    if (rect.bottom<top || rect.top>bottom || (area&&(rect.bottom<area.top||rect.top>area.bottom))) {close();return;}
    const below=bottom-rect.bottom-12,above=rect.top-top-8;
    const upward=below<120&&above>below;
    const height=Math.max(60,Math.min(240,upward?above:below));
    list.style.width=`${Math.min(rect.width,innerWidth-16)}px`;
    list.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-list.offsetWidth-8))}px`;
    list.style.maxHeight=`${height}px`;
    list.style.top=`${upward?Math.max(top+8,rect.top-Math.min(list.scrollHeight,height)-3):rect.bottom+3}px`;
  }
  window.addEventListener("scroll",positionSuggestions,true);
  window.addEventListener("resize",positionSuggestions);
  window.addEventListener("w95:resize",positionSuggestions);
  window.visualViewport?.addEventListener("resize",positionSuggestions);
  window.visualViewport?.addEventListener("scroll",positionSuggestions);

  function followerMinimum() {
    return 3_000;
  }

  function syncLeagueRequirements() {
    const kind=document.querySelector('input[name="kind"]:checked')?.value,hall=kind==='record',speedrun=kind==='speedrun',badgeOnly=hall&&document.getElementById('recordForm').dataset.endingOnly==='true',ending=hall&&document.getElementById('hasTrueEndingBadge').checked;
    document.getElementById("hasClearBadge").required = hall&&!badgeOnly;
    document.getElementById("hasTrueEndingBadge").required = false;
    for (const id of ["hasClearBadge", "hasTrueEndingBadge", "isRetry"]) {
      const checkbox = document.getElementById(id);
      checkbox.disabled = !hall||(badgeOnly&&id!=='hasTrueEndingBadge');
      if (!hall) checkbox.checked = false;
      checkbox.closest("label").classList.toggle("league-unavailable", !hall||(badgeOnly&&id!=='hasTrueEndingBadge'));
    }
    if (hall) document.getElementById("hasClearBadge").checked = true;
    document.getElementById("hallBadgeHint").hidden = !hall;
    document.getElementById("cupBadgeHint").hidden = hall;
    for(const id of ['completionBadges','retryFlag','casualFlag','timeClipField','badgeClipField','normalEvidenceHint'])document.getElementById(id).hidden=speedrun;
    for(const id of ['speedrunRules','runEvidenceTimes','runHundredthsField'])document.getElementById(id).hidden=!speedrun;
    for(const id of ['clipUrl','badgeClipUrl'])document.getElementById(id).disabled=speedrun;
    for(const id of ['retryFlag','casualFlag'])document.getElementById(id).hidden=speedrun||badgeOnly;
    document.getElementById('isCasual').disabled=speedrun||badgeOnly;
    document.getElementById('recordTimeDate').hidden=badgeOnly;document.getElementById('streamerColorField').hidden=badgeOnly;
    for(const id of ['loadingHours','loadingMinutes','loadingSeconds','clearDate']){document.getElementById(id).disabled=badgeOnly;document.getElementById(id).required=!badgeOnly;}
    document.getElementById('normalEvidenceHint').textContent=ending?`로딩·본편·진엔딩 클리어 배지 3개가 함께 보이는 클립 또는 다시보기를 입력해 주세요.${badgeOnly?'':' 본편 첫 등록에는 결과 화면 증빙도 필요합니다.'}`:'결과 시간 + 해당 배지가 보이는 증빙을 하나 이상 입력해 주세요.';
    document.getElementById('clipVerificationHint').textContent=ending?'클립은 자동 판독합니다. 로딩·본편·진엔딩 클리어 배지 3개를 함께 확인합니다.':'클립은 자동 판독합니다. 명예의 전당은 본편 클리어 배지, 풍선컵은 로딩 클리어 배지를 확인합니다.';
    document.querySelector('label[for=clipUrl]').textContent=ending?'진엔딩 클리어 배지 확인 클립 주소':'클립 주소';
    for(const id of ['runHundredths','vodStart','vodEnd',...Array.from(document.querySelectorAll('[data-vod-unit]'),input=>input.id)]){const field=document.getElementById(id);field.disabled=!speedrun;field.required=speedrun;}
    document.getElementById('vodUrl').required=speedrun;
    document.getElementById('recordTimeLabel').textContent=speedrun?'클리어 시간':'로딩에 쓴 시간';
    document.getElementById('recordTimeHint').textContent=speedrun?'외부 타이머의 로딩 미니게임 + 본편 전체 시간을 0.01초 단위로 입력합니다.':'게임 결과 화면의 ‘Loading에 쓴 시간’을 입력합니다.';
    document.getElementById('loadingTimeHelp').hidden=speedrun;
    document.querySelector('.time-row').classList.toggle('is-speedrun',speedrun);
    for(const [id,unit] of [['loadingHours','시간'],['loadingMinutes','분'],['loadingSeconds','초']])document.getElementById(id).setAttribute('aria-label',`${speedrun?'클리어 시간':'로딩 시간'}: ${unit}`);
    if(speedrun||badgeOnly){document.getElementById('isCasual').checked=false;document.getElementById('isCasual').setCustomValidity('');}
  }
  window.RecordFormConditions={sync:syncLeagueRequirements};
  const initialKind=new URLSearchParams(location.search).get('kind');
  if(['record','shortcut','speedrun'].includes(initialKind))document.querySelector(`input[name=kind][value="${initialKind}"]`).checked=true;
  syncLeagueRequirements();

  const help = document.getElementById("loadingTimeHelp"), example = document.getElementById("loadingTimeExample");
  document.body.append(example);
  function showExample(show) {
    example.hidden = !show;
    help.setAttribute("aria-expanded", String(show));
    if (!show) return;
    const rect = help.getBoundingClientRect();
    example.style.left = `${Math.max(12, Math.min(rect.left - 110, innerWidth - example.offsetWidth - 12))}px`;
    example.style.top = `${Math.max(8, rect.top - example.offsetHeight - 8)}px`;
  }
  help.addEventListener("mouseenter", () => showExample(true));
  help.addEventListener("mouseleave", () => showExample(false));
  help.addEventListener("focus", () => showExample(true));
  help.addEventListener("blur", () => showExample(false));
  help.addEventListener("click", () => showExample(true));
  help.addEventListener("keydown", event => { if (event.key === "Escape") showExample(false); });
  function positionExample() {
    if (!example.hidden) {
      const rect=help.getBoundingClientRect();
      const area=help.closest(".w95-group-content")?.getBoundingClientRect();
      showExample(rect.bottom>0 && rect.top<innerHeight && (!area || (rect.bottom>=area.top && rect.top<=area.bottom)));
    }
  }
  window.addEventListener("scroll", positionExample, {passive:true,capture:true});
  window.addEventListener("resize", positionExample);
  window.addEventListener("w95:resize", positionExample);

  function isEligible(row) {
    return Number.isFinite(row?.followerCount) && row.followerCount >= followerMinimum();
  }

  function profileUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && /(^|\.)pstatic\.net$/i.test(url.hostname) && !url.username && !url.password) return url.href;
    } catch {}
    return "profile-placeholder.svg";
  }

  function close() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  }

  function setSearching(busy) {
    loading.hidden = !busy;
    if (busy) input.setAttribute("aria-busy", "true");
    else input.removeAttribute("aria-busy");
  }

  function cancel() {
    version++;
    clearTimeout(timer);
    controller?.abort();
    if (!loading.hidden) status.textContent = "";
    setSearching(false);
    close();
  }

  function render() {
    list.replaceChildren();
    rows.forEach((row, index) => {
      const option = document.createElement("li");
      option.id = `streamer-option-${index}`;
      option.className = "suggest-item";
      option.dataset.index = String(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.setAttribute("aria-disabled", String(!isEligible(row)));
      const avatar = document.createElement("img");
      avatar.className = "suggest-avatar";
      avatar.alt = "";
      avatar.width = 28;
      avatar.height = 28;
      avatar.referrerPolicy = "no-referrer";
      avatar.loading = "lazy";
      avatar.decoding = "async";
      avatar.draggable = false;
      avatar.addEventListener("error", () => { avatar.src = "profile-placeholder.svg"; }, { once: true });
      avatar.src = profileUrl(row.channelImageUrl);
      const content = document.createElement("div");
      content.className = "suggest-content";
      const heading = document.createElement("div");
      heading.className = "suggest-heading";
      const name = document.createElement("strong");
      name.textContent = row.channelName;
      heading.append(name);
      const grade = row.verifiedMarkType === "PARTNER"
        ? ["badge-partner.svg", "파트너 채널"]
        : row.verifiedMarkType === "CHALLENGER"
          ? ["badge-challenger.svg", "챌린저 채널"]
          : null;
      if (grade) {
        const badge = document.createElement("img");
        badge.className = "suggest-badge";
        [badge.src, badge.alt] = grade;
        badge.title = badge.alt;
        badge.width = 14;
        badge.height = 16;
        badge.draggable = false;
        heading.append(badge);
      } else if (row.verified) {
        const verified = document.createElement("span");
        verified.className = "suggest-verification";
        verified.textContent = "인증 채널";
        heading.append(verified);
      }
      const detail = document.createElement("span");
      detail.className = "suggest-detail";
      const followers = Number.isFinite(row.followerCount)
        ? `팔로워 ${row.followerCount.toLocaleString("ko-KR")}명`
        : "팔로워 수 확인 불가";
      const restriction = isEligible(row) ? "" : Number.isFinite(row.followerCount)
        ? ` · 선택 불가: ${followerMinimum().toLocaleString("ko-KR")}명 이상 필요`
        : " · 선택 불가: 팔로워 수 확인 필요";
      detail.textContent = `${followers}${restriction} · chzzk.naver.com/${row.channelId}`;
      content.append(heading, detail);
      option.append(avatar, content);
      list.append(option);
    });
    list.hidden = rows.length === 0;
    positionSuggestions();
    input.setAttribute("aria-expanded", String(rows.length > 0));
    status.textContent = rows.length
      ? `후보 ${rows.length}개 중 선택 가능한 채널은 ${rows.filter(isEligible).length}개입니다. 현재 기준은 팔로워 ${followerMinimum().toLocaleString("ko-KR")}명 이상입니다.`
      : "검색 결과가 없습니다. 다른 이름으로 검색하거나 채널 주소를 직접 입력해 주세요.";
  }

  function select(index, focus = true) {
    const row = rows[index];
    if (!row || !isEligible(row)) return;
    if (!focus) input.blur(); // Commit mobile IME input before writing the chosen name.
    cancel();
    input.value = row.channelName;
    selectedUrl = `https://chzzk.naver.com/${row.channelId}`;
    selectedChannel = row;
    channelUrl.value = selectedUrl;
    document.dispatchEvent(new CustomEvent("streamer:selected", { detail: { channelId: row.channelId, channelName: row.channelName } }));
    status.textContent = `${row.channelName} 채널 주소를 채웠습니다. 본인의 채널인지 확인해 주세요.`;
    if (focus) input.focus({preventScroll:true});
  }

  async function search(query, requestVersion) {
    if (requestVersion !== version) return;
    if (!apiBase) {
      setSearching(false);
      status.textContent = "검색을 사용할 수 없습니다. 채널 주소를 직접 입력해 주세요.";
      return;
    }
    if (Date.now() < retryAt) {
      setSearching(false);
      status.textContent = `요청이 많습니다. ${Math.ceil((retryAt - Date.now()) / 1000)}초 후 다시 검색하거나 채널 주소를 직접 입력해 주세요.`;
      return;
    }
    const request = new AbortController();
    controller = request;
    setSearching(true);
    status.textContent = "치지직 채널을 검색하고 있습니다…";
    try {
      const response = await fetch(`${apiBase}/api/channel?name=${encodeURIComponent(query)}`, {
        signal: request.signal,
        credentials: "omit",
      });
      if (requestVersion !== version) return;
      if (response.status === 429) {
        const seconds = Number(response.headers.get("Retry-After"));
        retryAt = Date.now() + (Number.isFinite(seconds) && seconds > 0 ? seconds : 60) * 1000;
        throw new Error("rate_limit");
      }
      if (!response.ok) throw new Error("search_failed");
      const json = await response.json();
      if (requestVersion !== version) return;
      if (!json.ok) throw new Error("search_failed");
      const candidates = [json.channel, ...(Array.isArray(json.candidates) ? json.candidates : [])];
      const seen = new Set();
      rows = candidates.filter(row => {
        if (!row || !/^[a-f0-9]{32}$/i.test(row.channelId) || !row.channelName || seen.has(row.channelId)) return false;
        seen.add(row.channelId);
        return true;
      }).slice(0, 10);
      if (cache.size >= 30) cache.delete(cache.keys().next().value);
      cache.set(query, { rows, time: Date.now() });
      render();
    } catch (error) {
      if (requestVersion !== version || error.name === "AbortError") return;
      close();
      status.textContent = Date.now() < retryAt
        ? `요청이 많습니다. ${Math.ceil((retryAt - Date.now()) / 1000)}초 후 다시 검색하거나 채널 주소를 직접 입력해 주세요.`
        : "검색에 실패했습니다. 잠시 후 다시 검색하거나 채널 주소를 직접 입력해 주세요.";
    } finally {
      if (requestVersion === version) setSearching(false);
    }
  }

  function queueSearch() {
    if (suggestionGesture) return;
    cancel();
    if (selectedUrl && channelUrl.value === selectedUrl) {
      channelUrl.value = "";
      channelUrl.dispatchEvent(new Event("input", {bubbles:true}));
    }
    selectedUrl = "";
    selectedChannel = null;
    rows = [];
    status.textContent = "";
    const query = input.value.trim();
    // 한글의 마지막 글자가 조합 중이어도, 입력을 멈추면 검색합니다.
    if (!query) return;
    const cached = cache.get(query);
    if (cached && Date.now() - cached.time < 60_000) {
      rows = cached.rows;
      render();
      return;
    }
    setSearching(true);
    status.textContent = "검색을 준비하고 있습니다…";
    const requestVersion = version;
    timer = setTimeout(() => search(query, requestVersion), 300);
  }

  input.addEventListener("input", queueSearch);
  input.addEventListener("compositionstart", () => { composing = true; cancel(); });
  input.addEventListener("compositionend", () => { composing = false; queueSearch(); });
  input.addEventListener("focus", () => {
    if (input.value.trim() && !selectedUrl) queueSearch();
  });
  // Touch browsers can blur the input before generating click. Keep the tapped
  // option alive until pointerup, while leaving vertical swipe scrolling native.
  input.addEventListener("blur", () => { if (!suggestionGesture) cancel(); });
  input.addEventListener("keydown", event => {
    if (event.isComposing || composing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
      return;
    }
    if (list.hidden) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const eligible = rows.map((row, index) => isEligible(row) ? index : -1).filter(index => index >= 0);
      if (!eligible.length) return;
      const position = eligible.indexOf(activeIndex);
      const direction = event.key === "ArrowDown" ? 1 : -1;
      activeIndex = position < 0
        ? (direction === 1 ? eligible[0] : eligible.at(-1))
        : eligible[(position + direction + eligible.length) % eligible.length];
      [...list.children].forEach((option, index) => option.setAttribute("aria-selected", String(index === activeIndex)));
      const active = list.children[activeIndex];
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      select(activeIndex);
    }
  });
  list.addEventListener("pointerdown", event => {
    const option=event.target.closest("[role=option]");
    if (!option) return;
    if (event.pointerType === "mouse") {event.preventDefault();return;}
    suggestionGesture={id:event.pointerId,index:Number(option.dataset.index),x:event.clientX,y:event.clientY,scroll:list.scrollTop,moved:false};
  });
  list.addEventListener("pointermove",event=>{
    if(suggestionGesture?.id===event.pointerId&&Math.hypot(event.clientX-suggestionGesture.x,event.clientY-suggestionGesture.y)>10)suggestionGesture.moved=true;
  });
  document.addEventListener("pointerup",event=>{
    const gesture=suggestionGesture;
    if(!gesture||gesture.id!==event.pointerId)return;
    suggestionGesture=null;
    const option=event.target.closest("[role=option]");
    if(!gesture.moved&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<=10&&list.scrollTop===gesture.scroll&&option?.parentElement===list&&Number(option.dataset.index)===gesture.index)select(gesture.index,false);
    else if(document.activeElement!==input)cancel();
  });
  document.addEventListener("pointercancel",event=>{
    if(suggestionGesture?.id!==event.pointerId)return;
    suggestionGesture=null;
    if(document.activeElement!==input)cancel();
  });
  list.addEventListener("click", event => {
    if(list.hidden||(event.pointerType&&event.pointerType!=="mouse"))return;
    const option = event.target.closest("[role=option]");
    if (option) select(Number(option.dataset.index));
  });
  document.addEventListener("pointerdown",event=>{
    if(event.target!==input&&!list.contains(event.target))cancel();
  });
  channelUrl.addEventListener("input", () => {
    selectedUrl = "";
    selectedChannel = null;
    status.textContent = channelUrl.value.trim() ? "채널 주소의 팔로워 조건을 확인합니다." : "";
  });
  document.addEventListener("channel:eligibility", event => { if (event.detail.locked) cancel(); });
  document.querySelectorAll('input[name="kind"]').forEach(radio => {
    radio.addEventListener("change", () => {
      syncLeagueRequirements();
      cancel();
      let cleared = false;
      if (selectedChannel && !isEligible(selectedChannel)) {
        if (channelUrl.value === selectedUrl) {
          channelUrl.value = "";
          channelUrl.dispatchEvent(new Event("input", {bubbles:true}));
        }
        selectedChannel = null;
        selectedUrl = "";
        cleared = true;
      }
      if (rows.length) render();
      if (cleared) status.textContent = `선택한 채널이 팔로워 ${followerMinimum().toLocaleString("ko-KR")}명 기준에 미달하여 선택을 해제했습니다. 다른 후보를 선택해 주세요.`;
    });
  });
  window.addEventListener("pagehide", cancel);

  const color = document.getElementById("color");
  const picker = document.getElementById("colorPicker");
  picker.addEventListener("input", () => { color.value = picker.value.toUpperCase(); });
  color.addEventListener("input", () => {
    if (/^#[a-f0-9]{6}$/i.test(color.value)) picker.value = color.value;
  });
})();

function tickClock() {
  const el = document.getElementById("clock");
  if (!el) return;
  const d = new Date();
  const h = d.getHours();
  const ampm = h < 12 ? "오전" : "오후";
  const hh = h % 12 || 12;
  el.textContent = `${ampm} ${hh}:${String(d.getMinutes()).padStart(2, "0")}`;
}
tickClock();
setInterval(tickClock, 20_000);
