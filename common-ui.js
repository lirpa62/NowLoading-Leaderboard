/* 제목 속성 대신 키보드·마우스에 대응하는 95 스타일 도움말. */
(() => {
 const tip=document.createElement('div');tip.id='w95Tooltip';tip.className='w95-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
 let anchor,timer,pending,pointer,scrollTimer;
 function harvest(root) {
  const nodes=root instanceof Element?[root,...root.querySelectorAll('[title]')]:[...document.querySelectorAll('[title]')];
  for(const node of nodes){if(!node.hasAttribute('title')||node.matches('iframe,frame'))continue;const text=node.getAttribute('title');if(text)node.dataset.tooltip=text;if(!node.hasAttribute('aria-label')&&node.matches('button,a')&&node.textContent.trim().length<3)node.setAttribute('aria-label',text);node.removeAttribute('title');}
 }
 const clickTriggered=node=>node?.dataset.tooltipTrigger==='click';
 const pinned=()=>clickTriggered(anchor)&&anchor.getAttribute('aria-expanded')==='true';
 function hide(){clearTimeout(timer);timer=null;pending=null;if(anchor){const ids=(anchor.getAttribute('aria-describedby')||'').split(' ').filter(id=>id&&id!=='w95Tooltip');if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');if(clickTriggered(anchor))anchor.setAttribute('aria-expanded','false');}anchor=null;tip.hidden=true;}
 function position(){if(!anchor||tip.hidden)return;const rect=anchor.getBoundingClientRect();tip.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-tip.offsetWidth-8))}px`;tip.style.top=`${Math.max(8,rect.top-tip.offsetHeight-7)}px`;}
 function show(node,expanded=false){hide();anchor=node;tip.replaceChildren();const text=document.createElement('span');text.textContent=clickTriggered(node)&&!expanded?node.dataset.tooltipPreview||node.dataset.tooltip:node.matches('.spoiler[data-revealed]')?node.getAttribute('aria-label'):node.dataset.tooltip;
  if(node.dataset.tooltipImage){const image=document.createElement('img');image.src=node.dataset.tooltipImage;image.alt=node.dataset.tooltip;image.addEventListener('load',position,{once:true});tip.append(image);}
  tip.append(text);(node.closest('dialog[open]')||document.body).append(tip);tip.hidden=false;node.setAttribute('aria-describedby',[(node.getAttribute('aria-describedby')||''),'w95Tooltip'].join(' ').trim());if(clickTriggered(node))node.setAttribute('aria-expanded',String(expanded));position();
 }
 harvest(document);
 new MutationObserver(changes=>{for(const change of changes){if(change.type==='attributes')harvest(change.target);else for(const node of change.addedNodes)if(node instanceof Element)harvest(node);}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['title']});
 function schedule(node){if(!node||(clickTriggered(node)&&!node.dataset.tooltipPreview)||pinned()||node===anchor||node===pending)return;clearTimeout(timer);pending=node;timer=setTimeout(()=>show(node),160);}
 document.addEventListener('pointerover',event=>{const node=event.target.closest('[data-tooltip]');if(node&&!node.contains(event.relatedTarget))schedule(node);});
 document.addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY};schedule(event.target.closest('[data-tooltip]'));});
 document.addEventListener('pointerout',event=>{const node=event.target.closest('[data-tooltip]');if(!node||(node===anchor&&pinned())||node.contains(event.relatedTarget))return;if(node===anchor)hide();else if(node===pending){clearTimeout(timer);timer=null;pending=null;}});
 document.addEventListener('focusin',event=>{const node=event.target.closest('[data-tooltip]');if(node&&(!clickTriggered(node)||node.dataset.tooltipPreview))show(node);});document.addEventListener('focusout',hide);
 document.addEventListener('click',event=>{const node=event.target.closest('[data-tooltip-trigger="click"]');if(node){if(anchor===node&&pinned())hide();else show(node,true);}else if(clickTriggered(anchor))hide();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});window.addEventListener('scroll',()=>{hide();clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(pointer)schedule(document.elementFromPoint(pointer.x,pointer.y)?.closest('[data-tooltip]'));},180);},true);window.addEventListener('resize',hide);window.addEventListener('w95:resize',hide);
 if(document.querySelector('#recordForm,#chartLeague')){
  const badgeHelp={
   '본편 클리어 배지':['두 번째 본편 클리어 배지를 확인합니다.','badge-proof-main.png'],
   '로딩 클리어 배지':['첫 번째 로딩 클리어 배지를 확인합니다.','badge-proof-loading.png'],
   '진엔딩 클리어 배지':['로딩·본편·진엔딩 클리어 배지 3개를 확인합니다.','badge-proof-ending.png'],
  };
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){if(node.parentElement.closest('script,style,[data-tooltip],textarea'))continue;const value=node.textContent,matches=[...value.matchAll(/본편 클리어 배지|로딩 클리어 배지|진엔딩 클리어 배지/g)];if(!matches.length)continue;const fragment=document.createDocumentFragment();let at=0;
   for(const match of matches){fragment.append(value.slice(at,match.index));const span=document.createElement('span');span.className='badge-help';span.tabIndex=0;span.textContent=match[0];[span.dataset.tooltip,span.dataset.tooltipImage]=badgeHelp[match[0]];fragment.append(span);at=match.index+match[0].length;}fragment.append(value.slice(at));node.replaceWith(fragment);
  }
 }
})();
