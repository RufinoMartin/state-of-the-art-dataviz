import {parks} from '../visuals/streamgraph/cases/parks/case.js';
import {support} from '../visuals/streamgraph/cases/support/case.js';
import {tokens} from '../visuals/streamgraph/cases/tokens/case.js';
import {validate,rank} from '../visuals/streamgraph/model.js';
import {initial,encodeState,decodeState,periodName,reading,fmt} from '../visuals/streamgraph/state.js';
import {el,byId,button,icon,press,paint,inspectPoint,paintRanking,traceLayer} from '../visuals/streamgraph/render.js';
import {openDesk} from './panels.js';

import {startGallery} from './collection.js';

const files=JSON.parse(byId('sources').textContent);
const catalogue=JSON.parse(files['catalog.json']),catalog=catalogue[0];
const makers={parks:()=>parks(JSON.parse(files['visuals/streamgraph/cases/parks/visits.json'])),support,tokens};
const collection=[], memory=new Map();
for(const id of catalog.cases) {
  try { collection.push(validate(makers[id]())); }
  catch { /* An invalid case must not affect the other exhibits. */ }
}
let c, state, drag=null, anchor=null, cursorIndex=0;
const chart=byId('chart'), axis=byId('timeline'), desk=byId('desk');
const current=()=>memory.get(c.id);
const ctx={collection,choose,files,catalogue,select:selectRange};

function choose(id) {
  const target=collection.find(item=>item.id===id);
  if(!target) return;
  if(target===c && !byId('exhibit').hidden) return;
  c=target;cursorIndex=0;anchor=null;drag=null;
  mount(); commit(current()??initial(c));
}

function restore(opening=false) {
  const key=location.hash.slice(1).split('/')[0];
  if(ctx.gallery?.restore(key))return;
  const id=catalog.cases.includes(key) ? key : 'tokens';
  const found=collection.find(item=>item.id===id);
  if(desk.open) desk.close();
  drag=null;anchor=null;
  if(!found) {
    byId('exhibit').hidden=true;byId('fault').hidden=false;
    byId('fault').firstElementChild.textContent=`The ${id} data failed validation. Use Index to open an available case.`;
    return;
  }
  if(found!==c || byId('exhibit').hidden) {c=found;cursorIndex=0;mount();}
  commit(decodeState(c,location.hash),false);
  document.title=`${c.title} · Streamgraph — State Of The Art DataViz`;
  if(!opening)window.scrollTo(0,0);
}

function selectRange(start,end) {
  commit({...state,start,end,pin:-1});
}
function pin(at) {
  const outside=at<state.start || at>state.end;
  cursorIndex=at;
  commit({...state,...(outside?{start:0,end:c.labels.length-1}:{}),pin:state.pin===at?-1:at});
}
function commit(next,record=true) {
  memory.set(c.id,next);
  if(record)document.title=`${c.title} · Streamgraph — State Of The Art DataViz`;
  if(record && encodeState(c,next)!==location.hash) history.pushState(null,'',encodeState(c,next));
  draw(next);
}
function mount() {
  byId('fault').hidden=true;byId('exhibit').hidden=false;
  document.title=`${c.title} · Streamgraph — State Of The Art DataViz`;
  byId('question').replaceChildren(c.question[0]+' ',el('em','',c.question[1]));
  byId('sourceFlag').textContent=c.real?'Real data':'Synthetic';
  byId('sourceFlag').classList.toggle('synthetic',!c.real);
  byId('scope').textContent=c.context;byId('year').textContent=c.period;
  byId('metric').textContent=c.unit;
  for(const b of byId('cases').children) press(b,b.dataset.case===c.id);
  byId('presets').replaceChildren(...c.presets.map(([label,lo,hi])=>button(label,()=>selectRange(lo,hi))));
  axis.replaceChildren(...c.labels.map((text,i)=>{
    const b=button(text,()=>pin(i));
    b.title=text; b.setAttribute('aria-label','Pin '+text);
    b.addEventListener('focus',()=>{cursorIndex=i; if(state.pin===-1) inspectPoint(c,state,i);});
    b.addEventListener('blur',()=>inspectPoint(c,state,state.pin));
    b.addEventListener('keydown',e=>moveTime(e,i));
    return b;
  }));
  tickLabels();
}
function tickLabels() {
  const compact=chart.clientWidth/c.labels.length;
  const step=c.id==='support'?(compact<22?4:compact<44?2:1):c.id==='tokens'?(compact<23?4:compact<46?2:1):1;
  Array.from(axis.children).forEach((b,i)=>{
    let text=c.labels[i];
    if(c.id==='support') text=text.slice(0,2);
    if(c.id==='tokens') text=String(i+1);
    if(c.id==='parks' && compact<26) text=text.slice(0,1);
    b.textContent=text; b.classList.toggle('skip',i%step!==0);
  });
}
function moveTime(e,i) {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
  e.preventDefault();
  const last=c.labels.length-1;
  const k=e.key==='Home'?0:e.key==='End'?last:Math.max(0,Math.min(last,i+(e.key==='ArrowRight'?1:-1)));
  if(e.shiftKey) {
    anchor??=i;selectRange(Math.min(anchor,k),Math.max(anchor,k));
  } else anchor=null;
  axis.children[i].tabIndex=-1;axis.children[k].tabIndex=0;axis.children[k].focus({preventScroll:true});
}

function draw(s) {
  state=s;
  chart.classList.remove('tracing');
  for (const [i,b] of Array.from(byId('presets').children).entries()) {
    const [,a,z]=c.presets[i];press(b,s.start===a && s.end===z);
  }
  const all=s.start===0 && s.end===c.labels.length-1;
  Array.from(axis.children).forEach((b,i)=>{
    press(b,s.pin===i);b.tabIndex=i===cursorIndex?0:-1;
    b.classList.toggle('inside',!all && i>=s.start && i<=s.end);
  });
  paint(c,s);paintRanking(c,s,i=>commit({...state,solo:state.solo===i?-1:i}));
  inspectPoint(c,s,s.pin);
  byId('instruction').hidden=s.pin!==-1;
  byId('instruction').textContent=matchMedia('(pointer:coarse)').matches?'Drag for range · Tap to pin':'Drag to select a range · Click to pin';
  byId('unpin').hidden=s.pin<0;
  byId('unpin').textContent=s.pin>=0?'Unpin '+c.labels[s.pin]+'  ×':'';
  const pinDetails=s.pin<0?'':` ${c.labels[s.pin]}: `+rank(c,s.pin,s.pin).filter(r=>s.solo<0||r.i===s.solo).map(r=>`${r.name} ${fmt(r.value)}`).join(', ')+'.';
  byId('insight').textContent=reading(c,s);
  byId('insight').setAttribute('aria-label',byId('insight').textContent+pinDetails);
  const hint=byId('try');
  if(s.solo>=0) {
    hint.textContent='Show all five bands →';hint.onclick=()=>commit({...state,solo:-1});
  } else if(all) {
    hint.textContent=c.prompt+' →';hint.onclick=()=>selectRange(...c.presets[1].slice(1));
  } else {
    const [,lo,hi]=c.presets[1];
    const next=c.presets[lo===s.start && hi===s.end?2:1];
    hint.textContent='Compare with '+next[0]+' →';hint.onclick=()=>selectRange(...next.slice(1));
  }
}

function atPoint(e) {
  const box=chart.getBoundingClientRect();
  return Math.max(0,Math.min(c.labels.length-1,Math.floor((e.clientX-box.left)*c.labels.length/box.width)));
}
chart.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return;
  chart.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,at:atPoint(e),x:e.clientX,moved:false};
};
chart.onpointermove=e=>{
  if(!e.isPrimary) return;
  const i=atPoint(e);
  if(!drag) {
    if(state.pin<0 && e.pointerType!=='touch') inspectPoint(c,state,i);
    return;
  }
  if(Math.abs(e.clientX-drag.x)>5) drag.moved=true;
  if(!drag.moved || drag.last===i) return;
  drag.last=i;
  draw({...current(),start:Math.min(drag.at,i),end:Math.max(drag.at,i),pin:-1});
};
chart.onpointerup=e=>{
  if(!drag || drag.id!==e.pointerId) return;
  const from=drag.at,to=atPoint(e),moved=drag.moved || Math.abs(e.clientX-drag.x)>5;
  drag=null;
  if(moved) selectRange(Math.min(from,to),Math.max(from,to));else pin(to);
};
chart.onpointerleave=()=>{if(!drag) inspectPoint(c,state,state.pin);};
chart.onlostpointercapture=()=>{if(drag) {drag=null;draw(current());}};
byId('reset').onclick=()=>{cursorIndex=0;anchor=null;commit(initial(c));};
byId('unpin').onclick=()=>commit({...state,pin:-1});
byId('closeDesk').onclick=()=>desk.close();
desk.addEventListener('click',event=>{
  const b=desk.getBoundingClientRect();
  if(event.target===desk && (event.clientX<b.left||event.clientY<b.top)) desk.close();
});
for(const b of document.querySelectorAll('[data-panel]')) b.onclick=()=>openDesk(b.dataset.panel,c,state,ctx);
for(const item of collection) {
  const b=button(item.title,()=>choose(item.id));b.dataset.case=item.id;
  b.prepend(icon(item.icon)); byId('cases').append(b);
}
window.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !desk.open && state?.pin>=0 && byId('exhibit').getBoundingClientRect().bottom>0) {commit({...state,pin:-1});inspectPoint(c,state,-1);}
});
window.addEventListener('keyup',e=>{if(e.key==='Shift') anchor=null;});
// Mount the first exhibit even on a direct link to a later figure.
restore(true);
ctx.gallery=startGallery(ctx,()=>({c,state}));
if(!catalog.cases.includes(location.hash.slice(1).split('/')[0]) && location.hash)restore();
window.addEventListener('hashchange',()=>restore());
new ResizeObserver(()=>{if(!chart.clientWidth || !c) return; tickLabels();paint(c,state);inspectPoint(c,state,state.pin);}).observe(chart);