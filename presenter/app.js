const AUD=location.hash==='#audience',$=s=>document.querySelector(s),B=document.body;
B.className=AUD?'aud':'pre';
const secs=[...document.querySelectorAll('#main>section')],N=secs.length;
const steps=secs.map(s=>Math.max(0,...[...s.querySelectorAll('.fragment')].map(f=>+f.dataset.fragmentIndex+1)));
let st={i:0,s:0,black:false};
// ---------- 시연 화면
const demo={};
for(const box of document.querySelectorAll('#main .live')){
  const k=box.dataset.demo,f=document.createElement('iframe');
  demo[k]={f,ready:false,wait:[],log:[],down:false};f.title='시연 화면';box.appendChild(f);load(k);
}
function load(k){
  const d=demo[k];d.ready=false;d.wait=[];d.log=[];d.down=false;
  let h=DEMOS[k];if(AUD)h=h.replace(/<style>[\s\S]*?<\/style>/g,c=>c.replace(/:hover/g,':is(:hover,.hv)'));
  d.f.srcdoc=h.replace('</body>',()=>`<script>window.__demo=${JSON.stringify(k)};window.__lead=${!AUD};${BRIDGE}<\/script></body>`);
}
function give(k,ev){const d=demo[k];if(d.ready)d.f.contentWindow.postMessage({ev},'*');else d.wait.push(ev)}
async function replay(k,log){for(const ev of log){give(k,ev);await new Promise(r=>setTimeout(r,8))}}
// ---------- 화면 그리기
function paint(stage,i,s){[...stage.children].forEach((x,j)=>{
  x.classList.toggle('cur',j===i);
  if(j===i)x.querySelectorAll('.fragment').forEach(f=>{const n=+f.dataset.fragmentIndex;f.classList.toggle('visible',n<s);f.classList.toggle('current-fragment',n===s-1)})})}
function render(){
  paint($('#main'),st.i,st.s);
  if(AUD){B.classList.toggle('black',st.black);return}
  const n=NOTES[st.i];
  $('#head').innerHTML=`<span>${st.i+1}쪽</span>`;$('#head').append(n.title);
  showNote();$('#script').scrollTop=0;
  $('#no').textContent=`${st.i+1} / ${N}`;
  $('#bblack').classList.toggle('on',st.black);
  $('#breset').style.visibility=demoOf(st.i)?'':'hidden';
  $('#under').textContent=demoOf(st.i)?'이 화면에서 바로 조작하세요. 청중 화면에도 똑같이 나와요.':steps[st.i]?'슬라이드를 클릭하면 그림이 열리고, 다시 클릭하면 닫혀요.':'';
  const w=$('#next');w.innerHTML='';
  if(st.i+1<N){const c=secs[st.i+1].cloneNode(true);c.querySelectorAll('iframe').forEach(f=>f.replaceWith(Object.assign(document.createElement('div'),{textContent:'시연 화면',style:'position:absolute;inset:0;background:#EAF5FE;color:#0B5CAB;font-size:64px;font-weight:700;display:flex;align-items:center;justify-content:center'})));
    c.classList.add('cur');w.style.counterReset=`page ${st.i+1}`;w.append(c);$('#nextlabel').textContent=`다음: ${st.i+2}쪽 ${NOTES[st.i+1].title}`}
  else $('#nextlabel').textContent='마지막 쪽이에요';
  try{sessionStorage.i=st.i}catch{}
}
// ---------- 대본 고치기: 이 컴퓨터의 브라우저에 쪽마다 저장한다. base는 고칠 당시의 원래 대본
let editing=false;
const nkey=()=>KEY+secs[st.i].id;
const saved=()=>{try{return JSON.parse(localStorage[nkey()])}catch{return null}};
const state=(t,bad)=>{$('#saved').textContent=t;$('#saved').className=bad?'bad':''};
function showNote(){
  const o=NOTES[st.i].html,v=saved(),mine=v&&v.base===o;
  $('#script').innerHTML=mine?v.html:o;
  $('#borig').style.display=mine?'':'none';$('#bold').style.display=v&&!mine?'':'none';
  state(mine?'고친 대본이에요':'');
}
function store(h){
  try{localStorage[nkey()]=JSON.stringify({base:NOTES[st.i].html,html:h});$('#borig').style.display='';$('#bold').style.display='none';state('저장됐어요')}
  catch{state('저장하지 못했어요',true)}
}
function edit(on){
  editing=on;const s=$('#script');s.contentEditable=on?'plaintext-only':'false';s.classList.toggle('edit',on);
  $('#bedit').textContent=on?'고치기 끝':'대본 고치기';$('#bedit').classList.toggle('on',on);
  if(on)s.focus();else s.blur();
}
const demoOf=i=>secs[i].querySelector('.live')?.dataset.demo;
function fit(){
  const W=innerWidth,H=innerHeight,m=$('#main');
  if(AUD){const k=Math.min(W/1920,H/1080);m.style.transform=`translate(${(W-1920*k)/2}px,${(H-1080*k)/2}px) scale(${k})`;return}
  const side=Math.max(340,Math.min(560,W*.3)),aw=W-side-32,ah=H-64-32-34-Math.min(130,H*.14),k=Math.min(aw/1920,ah/1080);
  $('#side').style.width=side+'px';
  m.style.transform=`translate(16px,16px) scale(${k})`;
  $('#under').style.cssText=`left:18px;top:${16+1080*k+10}px`;
  const y=16+1080*k+46,nh=Math.max(0,H-64-y-14),q=Math.min(nh/1080,.25);$('#nextbox').style.cssText=`left:16px;top:${y}px;visibility:${nh<70?'hidden':'visible'}`;$('#nextwrap').style.cssText=`width:${1920*q}px;height:${1080*q}px`;$('#next').style.transform=`scale(${q})`;
}
addEventListener('resize',fit);
// ---------- 두 창 연결
let peer=AUD?opener:null,seen=0;
const tell=m=>{if(peer&&!(peer.closed))peer.postMessage(Object.assign({deck:1},m),'*')};
function go(i,s,black=false){st={i:Math.max(0,Math.min(N-1,i)),s,black};render();tell({st})}
function next(){if(st.black)go(st.i,st.s);else if(st.s<steps[st.i])go(st.i,st.s+1);else if(st.i<N-1)go(st.i+1,0)}
function prev(){if(st.black)go(st.i,st.s);else if(st.s>0)go(st.i,st.s-1);else if(st.i>0)go(st.i-1,steps[st.i-1])}
addEventListener('message',e=>{
  const m=e.data;if(!m||typeof m!=='object')return;
  if(m.demo&&demo[m.demo]&&e.source===demo[m.demo].f.contentWindow){
    const d=demo[m.demo];
    if(m.ready){d.ready=true;const w=d.wait;d.wait=[];replay(m.demo,w)}
    if(m.nav)key(m.nav);
    if(m.ev&&!AUD){
      const keep=m.ev.filter(o=>{if(o.t==='pointerdown')d.down=true;const k=o.t!=='pointermove'||d.down;if(o.t==='pointerup'||o.t==='pointercancel')d.down=false;return k&&o.t!=='leave'});
      if(keep.length)d.log.push(keep);
      tell({ev:m.ev,k:m.demo});
    }
    return;
  }
  if(!m.deck)return;
  if(AUD){
    if(e.source!==opener)return;
    if(m.st){st=m.st;render()}
    if(m.ev)give(m.k,m.ev);
    if(m.reset)load(m.reset);
    if(m.logs)for(const k in m.logs){load(k);demo[k].wait=m.logs[k]}
  }else{
    if(m.hello){const first=!seen||peer!==e.source;peer=e.source;seen=Date.now();conn();if(m.hello===1||first){tell({st});tell({logs:Object.fromEntries(Object.keys(demo).map(k=>[k,demo[k].log]))})}}
    if(m.key)key(m.key);
  }
});
function key(k){
  if(AUD){tell({key:k});return true}
  if(['ArrowRight','PageDown',' ','Enter','ArrowDown'].includes(k))next();
  else if(['ArrowLeft','PageUp','ArrowUp','Backspace'].includes(k))prev();
  else if(k==='Home')go(0,0);else if(k==='End')go(N-1,0);
  else if(k==='b'||k==='B'||k==='ㅠ')go(st.i,st.s,!st.black);
  else return false;
  return true;
}
addEventListener('keydown',e=>{
  if(editing&&e.target.id==='script'){if(e.key==='Escape'&&!e.isComposing)edit(false);return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(AUD&&(e.key==='f'||e.key==='F'||e.key==='ㄹ')){full();return}
  if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;
  if(e.key.length>1&&!/^(Arrow|Page|Home|End|Enter|Backspace)/.test(e.key))return;
  if(key(e.key))e.preventDefault();
});
// ---------- 창별 시작
const full=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
let conn=()=>{};
if(AUD){
  document.title='청중 화면';
  addEventListener('click',full);
  document.addEventListener('fullscreenchange',()=>B.classList.toggle('full',!!document.fullscreenElement));
  tell({hello:1});setInterval(()=>tell({hello:2}),1000);
}else{
  document.title='발표자 화면 - '+TITLE;
  conn=()=>{const ok=Date.now()-seen<4000;$('#conn').className=ok?'ok':'';$('#conn').textContent=ok?'● 청중 화면 연결됨':'● 청중 화면이 열려 있지 않아요'};
  setInterval(conn,1000);conn();
  $('#bopen').onclick=()=>{const w=open(location.href.split('#')[0]+'#audience','tableau_audience','popup,width=1280,height=720');if(!w){alert('브라우저가 새 창을 막았어요. 주소창 오른쪽의 팝업 차단 표시를 눌러 허용해 주세요.');return}peer=w};
  $('#bprev').onclick=prev;$('#bnext').onclick=next;$('#bblack').onclick=()=>go(st.i,st.s,!st.black);
  $('#breset').onclick=()=>{const k=demoOf(st.i);if(k){load(k);tell({reset:k})}};
  let fs=24;try{fs=+localStorage.fs||24}catch{}
  const size=d=>{fs=Math.max(16,Math.min(44,fs+d));$('#script').style.setProperty('--fs',fs+'px');try{localStorage.fs=fs}catch{}};size(0);
  $('#bminus').onclick=()=>size(-2);$('#bplus').onclick=()=>size(2);
  edit(false);
  $('#bedit').onclick=()=>edit(!editing);
  $('#script').addEventListener('input',()=>store($('#script').innerHTML));
  $('#borig').onclick=()=>{if(confirm('이 쪽에서 고친 내용을 지우고 원래 대본으로 되돌릴까요?')){try{delete localStorage[nkey()]}catch{}showNote()}};
  $('#bold').onclick=()=>{const v=saved();if(v)store(v.html);showNote()};
  let t0=null;$('#btime').onclick=()=>{t0=t0?null:Date.now();tick()};
  const tick=()=>{const s=t0?Math.floor((Date.now()-t0)/1000):0;$('#time').textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;$('#btime').textContent=t0?'시간 처음으로':'시간 재기'};
  setInterval(tick,500);tick();
  $('#main').addEventListener('click',e=>{if(e.target.closest('a,.live'))return;if(steps[st.i])go(st.i,st.s===1?2:1)});
  document.querySelectorAll('#main a').forEach(a=>{a.target='_blank';a.rel='noopener'});
  document.querySelectorAll('#bar button,#borig,#bold').forEach(b=>b.addEventListener('click',()=>b.blur()));
  try{st.i=Math.min(N-1,+sessionStorage.i||0)}catch{}
}
fit();render();
