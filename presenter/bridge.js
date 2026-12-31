// 시연 화면 안에서 조작을 주고받는 부분
(()=>{
const lead=!!(window.__lead);
const path=n=>{const a=[];while(n&&n!==document.documentElement&&n.parentNode){a.unshift([].indexOf.call(n.parentNode.childNodes,n));n=n.parentNode}return a};
const find=a=>{let n=document.documentElement;for(const i of a){n=n.childNodes[i];if(!n)return null}return n};
const up=m=>parent.postMessage(Object.assign({demo:window.__demo},m),'*');
if(lead){
  let q=[],skip=null;
  const push=o=>{if(!q.length)setTimeout(()=>{up({ev:q});q=[]});q.push(o)};
  const T=['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu'];
  for(const t of T)addEventListener(t,e=>{
    if(t==='click'){
      if(skip&&e.target===skip){skip=null;return}           // 글자를 누르면 체크 상자 클릭이 한 번 더 생기므로 한 번만 보낸다
      const l=e.target.closest&&e.target.closest('label');
      if(l&&l.control&&l.control!==e.target){skip=l.control;setTimeout(()=>skip=null)}
    }
    push({t,x:e.clientX,y:e.clientY,b:e.button,s:e.buttons,p:path(e.target)});
  },true);
  document.documentElement.addEventListener('pointerleave',()=>push({t:'leave'}));
  addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){e.preventDefault();up({nav:e.key})}
    else if(e.key==='Escape')push({t:'keydown',k:e.key,p:[]});
  },true);
}else{
  const cur=document.createElement('div');let hv=[],idle;
  cur.innerHTML='<svg width="34" height="44" viewBox="0 0 17 22"><path d="M1 1v16l4-4 3 7 3-1.300-3-6.700h6z" fill="#fff" stroke="#111" stroke-width="1.300"/></svg>';
  cur.style.cssText='position:fixed;left:0;top:0;z-index:99999;pointer-events:none;display:none';
  document.documentElement.appendChild(cur);
  const over=n=>{hv.forEach(e=>e.classList.remove('hv'));hv=[];for(;n&&n.classList;n=n.parentNode){n.classList.add('hv');hv.push(n)}};
  addEventListener('message',e=>{
    if(e.source!==parent||!e.data.ev)return;
    for(const o of e.data.ev){
      if(o.t==='leave'){over(null);cur.style.display='none';document.documentElement.dispatchEvent(new PointerEvent('pointerleave'));continue}
      const n=find(o.p)||document.elementFromPoint(o.x,o.y)||document.body;
      if(o.t==='keydown'){n.dispatchEvent(new KeyboardEvent('keydown',{key:o.k,bubbles:true}));continue}
      const i={bubbles:true,cancelable:true,view:window,clientX:o.x,clientY:o.y,button:o.b,buttons:o.s};
      n.dispatchEvent(o.t.startsWith('pointer')?new PointerEvent(o.t,Object.assign(i,{pointerId:1,isPrimary:true,pointerType:'mouse'})):new MouseEvent(o.t,i));
      if(o.t==='pointermove'||o.t==='pointerdown'){
        cur.style.display='block';cur.style.transform=`translate(${o.x}px,${o.y}px)`;over(n.nodeType===1?n:n.parentNode);
        clearTimeout(idle);idle=setTimeout(()=>cur.style.display='none',4000);
      }
    }
  });
}
up({ready:1});
})();
