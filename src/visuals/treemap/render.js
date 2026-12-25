// Group → three disjoint leaves. Areas, not label sizes, carry the measure.
const cases=[
 {id:'weights',title:'Model files',question:['What fills the','model registry?'],context:'Physical storage · GB',period:'June snapshot',unit:'GB',groups:['Checkpoints','Adapters','Exports'],
 data:[['Base',380],['Tune',156],['Resume',94],['Legal',36],['Code',40],['Help',54],['INT8',55],['FP16',145],['INT4',40]],
 method:'Each physical file belongs to one artifact family and one bundle. Shared blobs are charged once to the owning bundle. Resume includes optimiser state. Storage is not the memory needed to serve the model.',why:'A family can dominate the registry while one large export rivals an entire family. Zoom separates files that look negligible at full scale.'},
 {id:'storage',title:'Lakehouse',question:['Which data layer','holds the most history?'],context:'Retained object versions · TB',period:'Month end',unit:'TB',groups:['Raw','Curated','Serving'],
 data:[['Current',110],['History',170],['Staging',70],['Current',180],['History',85],['Staging',35],['Current',45],['History',95],['Staging',10]],
 method:'Each retained byte is assigned once by layer and object state. History excludes the current version and staging. Values are compressed physical bytes, not logical table size. Retention obligations are not inferred.',why:'The nested rectangles put the amount of history beside the footprint of its parent layer. A high within-layer share need not be the largest absolute volume.'},
 {id:'holdings',title:'Portfolio',question:['Is one position','larger than a sector?'],context:'Long holdings · CHF millions',period:'June close',unit:'M CHF',groups:['Technology','Financials','Energy'],
 data:[['Nova',240],['Pico',120],['Byte',60],['Cedar',160],['Rhine',130],['Harbor',90],['Dawn',95],['Delta',65],['Spark',40]],
 method:'One issuer belongs to one sector. All market values are converted to CHF at the same close. Only long positions, no netting. Weight is not a risk contribution or a recommendation.',why:'A single large issuer can outweigh an entire sector. A flat ranking makes issuer comparisons easy but loses the sector totals.'}
].map(c=>({...c,initial:[0,c.id==='storage'?1:0],origin:'Synthetic inventory v1. The case lists nine non-overlapping balances, grouped in threes. Names and values are illustrative.',guide:'Colour groups related balances. Rectangle area is the share of the displayed total. Select a block, then open its group to change the denominator. The side panel keeps both totals visible.'}));
const valid=(c,s)=>Array.isArray(s)&&s.length===2&&s.every(Number.isInteger)&&s[0]>=0&&s[0]<=3&&!!c.data[s[1]]&&(!s[0]||Math.floor(s[1]/3)===s[0]-1);
const sumCells=a=>a.reduce((n,b)=>n+b.value,0),pct=(n,d)=>(100*n/d).toFixed(1)+'%';
function view(c,[scope,idx]){
 const all=c.data.map(([name,value],i)=>({name,value,i,g:Math.floor(i/3)}));
 const selected=all[idx],group=selected.g,sub=all.filter(x=>x.g===group),visible=scope?sub:all;
 const total=sumCells(visible),grand=sumCells(all),parent=sumCells(sub),name=c.groups[group];
 const show=n=>`${n} ${c.unit}`;
 let summary=scope?`${selected.name} makes up ${pct(selected.value,parent)} of ${name}, versus ${pct(selected.value,grand)} of the full total.`:`${name} holds ${pct(parent,grand)} of the total. ${selected.name} alone accounts for ${pct(selected.value,grand)}.`;
 let action=scope?['Show all groups',[0,idx]]:['Open '+name,[group+1,idx]];
 const totals=c.groups.map((_,k)=>sumCells(all.filter(x=>x.g===k)));
 if(!scope&&c.id==='storage'&&selected.name==='History'){
  const history=all.filter(x=>x.name==='History');
  const largest=history.reduce((a,b)=>a.value>b.value?a:b);
  const share=history.reduce((a,b)=>a.value/totals[a.g]>b.value/totals[b.g]?a:b);
  summary=`${c.groups[largest.g]} holds the most history (${show(largest.value)}). ${c.groups[share.g]} has a smaller archive (${show(share.value)}) but the highest share of its own layer.`;
  action=['Inspect history within '+c.groups[share.g],[share.g+1,share.i]];
 }
 if(!scope&&c.id==='holdings'){
  const other=totals.map((value,g)=>({value,g})).filter(x=>x.g!==group).sort((a,b)=>a.value-b.value)[0];
  summary=`${selected.name} (${show(selected.value)}) is ${selected.value>other.value?'larger than':selected.value<other.value?'smaller than':'equal to'} the entire ${c.groups[other.g]} sector (${show(other.value)}).`;
 }
 return {total,visible,heading:name+' / '+selected.name,stats:[['Balance',show(selected.value),'#deff66'],['Group total',show(parent)],['Within group',pct(selected.value,parent)],['Full total',show(grand)],['Of full total',pct(selected.value,grand)]],
 hint:`Area base: ${scope?name:'All groups'} · ${show(total)} · Select a rectangle`,
 summary,action,
 controls:[{label:'Scope',options:['All',...c.groups],index:scope,change:i=>[i,i?3*(i-1):idx]},
 {label:'Inspect',options:visible.map(x=>c.groups[x.g]+' / '+x.name),index:visible.indexOf(selected),change:i=>[scope,visible[i].i]}],
 columns:['Group','Bundle',c.unit,'Of view','Of full total'],rows:visible.map(x=>[c.groups[x.g],x.name,x.value,pct(x.value,total),pct(x.value,grand)])};
}
// Recursively split the long axis, preserving each group before dividing its leaves.
function tiles(v,w,h){
 const out=[];
 function split(a,x,y,width,height){
  if(a.length===1){const b=a[0];if(b.group)split(b.group,x,y,width,height);else out.push({...b,x,y,w:width,h:height});return;}
  const fraction=a[0].value/sumCells(a),horizontal=width>=height;
  const dx=horizontal?width*fraction:0,dy=horizontal?0:height*fraction;
  split(a.slice(0,1),x,y,dx||width,dy||height);split(a.slice(1),x+dx,y+dy,width-dx,height-dy);
 }
 const groups=[...new Set(v.visible.map(x=>x.g))].map(i=>{const group=v.visible.filter(x=>x.g===i).sort((a,b)=>b.value-a.value);return {group,value:sumCells(group)};});
 split(groups.sort((a,b)=>b.value-a.value),0,0,w,h);return out;
}
function draw(c,[scope,idx],v,g){
 const {w,h,rect,text,line,act}=g,colors=['#78c5ff','#c19afe','#70f3dc'];
 const boxes=tiles(v,w,h-28);
 c.groups.forEach((name,i)=>{if(!scope||scope===i+1)text(scope?w/2:w*(i+.5)/3,15,name,{fill:colors[i],'font-size':w<410?10:12});});
 for(const b of boxes){
  const {x,i,name,value}=b,y=b.y+28,hot=i===idx,ink=hot?'#deff66':colors[b.g];
  rect(x,y,b.w,b.h,{fill:ink,'fill-opacity':hot?.29:.13,stroke:'#080e13','stroke-width':2});
  for(let k=9;k<b.w+b.h;k+=9)line(x+Math.max(0,k-b.h),y+Math.min(k,b.h),x+Math.min(k,b.w),y+Math.max(0,k-b.w),{stroke:ink,opacity:.14});
  rect(x+2,y+2,b.w-4,b.h-4,{fill:'none',stroke:ink,opacity:hot?1:.44,'stroke-width':hot?2:1});
  const cx=x+b.w/2,cy=y+b.h/2,wide=b.w>name.length*7.6+10&&b.h>46;
  if(wide)text(cx,cy-6,name,{fill:'#eef6f8','font-size':12});
  if(b.w>38&&b.h>24)text(cx,cy+(wide?15:4),value,{fill:ink,'font-size':b.w>84&&b.h>65?18:11});
  act(rect(x,y,b.w,b.h,{fill:'transparent'}),`${c.groups[b.g]} / ${name}: ${value} ${c.unit}`,[scope,i]);
 }
}
export const treemap={cases,valid,view,draw,tiles};
