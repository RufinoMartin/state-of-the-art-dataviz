// DOM construction: text and URLs are never interpreted as HTML.
import {layout, ribbon, contour} from './geometry.js';
import {rank, sum} from './model.js';
import {fmt, periodName} from './state.js';

export const byId = id => document.getElementById(id);
export function el(tag,cls='',text='') {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  node.textContent=text;
  return node;
}
export function svg(tag,attrs={},text='') {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  if(text) node.textContent=text;
  return node;
}
export function icon(name) {
  const node=svg('svg',{class:'icon','aria-hidden':true});
  node.append(svg('use',{href:'#'+name}));
  return node;
}
export function button(label,action,cls='') {
  const b=el('button',cls,label);
  b.type='button'; b.addEventListener('click',action);
  return b;
}
export const press = (node,isOn) => node.setAttribute('aria-pressed',String(isOn));

export function previewCurve(c) {
  const node=svg('svg',{viewBox:'0 0 168 58','aria-hidden':true});
  const {bands}=layout(c.series,168,58);
  bands.forEach((b,i)=>node.append(svg('path',{d:ribbon(b),fill:c.palette[i]})));
  return node;
}

// Find a horizontal label position with enough ink above and below it.
// If the layer is too thin we keep its text in the adjacent ranking.
function directLabel(band,name,width,step,selection) {
  const size=width<480?11:width<750?12:14;
  const half=name.length*size*.3+7;
  const left=step*selection.start, right=step*(selection.end+1);
  let best=null;
  band.forEach((p,i)=>{
    const x=p.x;
    if(x<left+half || x>right-half) return;
    const y=(p.top+p.bottom)/2;
    const previous=band[i-1]??p, next=band[i+1]??p;
    const margin=Math.min(1,half/step);
    const available=Math.min(y-p.top,p.bottom-y,
      ...[previous,next].flatMap(d=>[y-p.top-(d.top-p.top)*margin,p.bottom-y+(d.bottom-p.bottom)*margin]));
    const score=available-Math.abs(x/width-.5)*6;
    if(available>size*.68 && (!best || score>best.score)) best={x,y,score};
  });
  if(!best) return null;
  return svg('text',{x:best.x,y:best.y,'text-anchor':'middle','dominant-baseline':'central',
    'font-size':size,'font-weight':600,fill:'var(--label)','pointer-events':'none'},name);
}

// Glacier wireframe: the outer boundary carries the measure. Interior
// contours interpolate within the same band and are not observations.
function paintBand(group,band,color) {
  group.append(svg('path',{d:ribbon(band),fill:color,'fill-opacity':.23,class:'shape'}));
  const height=Math.max(...band.map(p=>p.bottom-p.top));
  function line(f,opacity,width) {
    group.append(svg('path',{d:contour(band,f),stroke:color,fill:'none',
      'stroke-width':width,'stroke-opacity':opacity,'pointer-events':'none'}));
  }
  const threads=Math.max(3,Math.min(42,Math.round(height/3.3)));
  for(let j=1;j<threads;j++) line(j/threads,.56,.78);
  line(0,1,1.35);
  line(1,.8,.72);
}

export function paint(c,s) {
  const host=byId('chart'), w=host.clientWidth, h=host.clientHeight;
  if(!w || !h) return;
  const pad=13, H=h-2*pad;
  const {bands,step}=layout(c.series,w,H,s.solo);
  const root=svg('svg',{width:'100%',height:'100%',viewBox:`0 0 ${w} ${h}`,'aria-hidden':true});
  const graph=svg('g',{transform:`translate(0 ${pad})`});
  root.append(graph);
  for(const p of bands[0]) graph.append(svg('line',{x1:p.x,x2:p.x,y1:0,y2:H+pad,stroke:'var(--muted)','stroke-opacity':.16,'stroke-dasharray':'2 5'}));
  const labels=svg('g',{'pointer-events':'none'});
  bands.forEach((b,i)=>{
    if(s.solo!==-1 && s.solo!==i) return;
    const color=c.palette[i], group=svg('g',{class:'layer','data-band':i});
    paintBand(group,b,color);
    graph.append(group);
    const name=c.series[i].name;
    const label=directLabel(b,name,w,step,s);
    if(label) {
      label.dataset.label=String(i);
      label.setAttribute('fill',color);
      labels.append(label);
    }
  });
  graph.append(labels);
  if(s.solo>=0) {
    graph.append(svg('line',{x1:0,x2:w,y1:H,y2:H,stroke:'var(--ink)'}),
      svg('text',{x:2,y:H+12,fill:'var(--ink)','font-size':11},'0'));
  }
  // Keep the original silhouette in view. Only the selected cells drive totals.
  for (const [x,size] of [[0,step*s.start],[(s.end+1)*step,w-(s.end+1)*step]]) {
    if(size<.01) continue;
    const edge=x || size;
    graph.append(svg('rect',{x,y:-pad,width:size,height:h,fill:'var(--bg)',opacity:.72,'pointer-events':'none'}),
      svg('line',{x1:edge,x2:edge,y1:0,y2:H+pad,stroke:'var(--accent)','stroke-opacity':.78,'pointer-events':'none'}));
  }
  root.append(svg('g',{id:'cursor','pointer-events':'none'}));
  host.replaceChildren(root);
  const type=s.solo<0?'Streamgraph':c.series[s.solo].name+' from zero';
  host.setAttribute('aria-label',`${type}: ${c.unit}, ${c.period}. Selection: ${periodName(c,s)}. Exact values in Data and sources.`);
}

export function inspectPoint(c,s,at) {
  const cursor=byId('cursor'), tip=byId('tooltip'), host=byId('chart');
  if(!cursor) return;
  cursor.replaceChildren(); tip.hidden=true;
  if(at<0) return;
  const w=host.clientWidth, h=host.clientHeight;
  const {bands}=layout(c.series,w,h-26,s.solo);
  const x=bands[0][at].x;
  cursor.append(svg('line',{x1:x,x2:x,y1:0,y2:h,stroke:'#faf8ec','stroke-width':1.2}));
  tip.replaceChildren(el('strong','',c.labels[at]+(at===s.pin?' · Pinned':'')));
  const rows=rank(c,at,at);
  for(const row of rows) {
    if(s.solo>=0 && row.i!==s.solo) continue;
    const p=bands[row.i][at];
    cursor.append(svg('circle',{cx:x,cy:(p.top+p.bottom)/2+13,r:3.5,fill:'var(--bg)',stroke:'#fff','stroke-width':1.5}));
    const line=el('div'), title=el('span','',row.name), mark=el('i');
    mark.style.background=c.palette[row.i]; title.prepend(mark);
    line.append(title,el('b','',fmt(row.value)));tip.append(line);
  }
  tip.hidden=false;
  const pos=x>w/2 ? x-tip.offsetWidth-14 : x+14;
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,pos))+'px';
  tip.style.top='0px';
}

export function paintRanking(c,s,onSelect) {
  const list=byId('ranking'), rows=rank(c,s.start,s.end);
  const old=new Map(Array.from(list.children,b=>[b.dataset.id,b.getBoundingClientRect().top]));
  const active=document.activeElement;
  const same=list.dataset.case===c.id;
  if(!same) {list.replaceChildren();list.dataset.case=c.id;}
  const controls=rows.map(row=>{
    const key=String(row.i);
    const b=list.querySelector(`[data-id="${key}"]`)??button('',()=>onSelect(row.i),'rank');
    if(!b.childElementCount) {
      b.dataset.id=key;
      b.style.setProperty('--hue',c.palette[row.i]);
      const meter=el('span','meter');meter.append(el('i'));
      b.append(el('span','number'),el('span','label',row.name),el('span','value'),meter);
      b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse') traceLayer(row.i);});
      b.addEventListener('pointerleave',()=>traceLayer(-1));
    }
    b.querySelector('.number').textContent=String(row.rank).padStart(2,'0');
    b.querySelector('.value').textContent=fmt(row.value);
    b.querySelector('.meter i').style.width=100*row.value/Math.max(1,rows[0].value)+'%';
    press(b,s.solo===row.i);
    b.setAttribute('aria-label',`Rank ${row.rank}. ${row.name}, ${fmt(row.value)}. ${s.solo===row.i?'Show all':'View against zero'}`);
    return b;
  });
  const moved=controls.some((b,i)=>list.children[i]!==b);
  if(moved) {
    list.replaceChildren(...controls);
    if(controls.includes(active)) active.focus({preventScroll:true});
    if(same && !matchMedia('(prefers-reduced-motion: reduce)').matches) for(const b of controls) {
      const dy=old.get(b.dataset.id)-b.getBoundingClientRect().top;
      if(dy) b.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:290,easing:'ease-out'});
    }
  }
  byId('total').textContent=fmt(sum(rows.map(r=>r.value)));
  byId('period').textContent=periodName(c,s);
  byId('focusHint').textContent=s.solo<0?'Select a row to view it against zero.':`Showing ${c.series[s.solo].name} from zero. Select again for all.`;
}
export function traceLayer(i) {
  const host=byId('chart'), hot=host.querySelector(`[data-band="${i}"]`);
  host.classList.toggle('tracing',!!hot);
  for (const layer of host.querySelectorAll('.layer')) layer.classList.toggle('hot',layer===hot);
  for(const name of host.querySelectorAll('[data-label]')) name.style.opacity=!hot || Number(name.dataset.label)===i ? 1 : .18;
}