// [segment, prior observation, current observation, policy target]
const cases=[
 {id:'evals',title:'LLM evals',question:['Which skills improved','but still miss the bar?'],context:'Pass rate · 500 fixed prompts per skill',period:'Build 17 → 18',unit:'%',delta:'pp',dir:1,axis:[50,100],
 data:[['Retrieval',62,89,86],['Citations',69,78,94],['SQL',75,86,90],['Refusal',96,91,95],['Tools',65,87,85],['Summary',86,95,92]],
 method:'Binary rubric, one response per prompt per build. Each skill has a different minimum. These are percentage points, not relative lifts. Equal sample sizes do not establish significance or generalisation.',why:'A release can gain the most points on one skill and remain furthest from ready on another. A single pass rate hides both the starting point and the gate.'},
 {id:'settlement',title:'Settlement',question:['Which desk still','takes too long?'],context:'Median settlement delay · minutes',period:'May → June',unit:' min',delta:'min',dir:-1,axis:[0,100],
 data:[['Rates',90,42,50],['Equities',62,48,30],['Collateral',35,58,35],['Funds',55,31,35],['FX',22,14,15],['Repo',38,22,22]],
 method:'Each observation is a desk median from instruction to confirmation for completed trades only. The limit is a ceiling, not an observation. Outstanding trades and tail delays are outside this comparison.',why:'A move to the left is faster here. The individual ceiling distinguishes a slow desk that still meets its service target from a faster one that misses it.'},
 {id:'uptime',title:'Reliability',question:['Which service still','exceeds its budget?'],context:'Unavailable minutes · lower is better',period:'Two 30-day windows',unit:' min',delta:'min',dir:-1,axis:[0,120],
 data:[['Gateway',108,32,43],['Broker',72,52,22],['Search',78,65,86],['Auth',18,25,10],['Ledger',42,12,15],['Exports',70,91,86]],
 method:'Minutes unavailable per service after merging overlapping intervals within that service. Budgets are fixed per 30 days. Concurrent failures mean the rows must not be summed as customer downtime.',why:'Two services can lose the same number of minutes yet face very different budgets. The additional tick shows how much margin each has left.'}
].map(c=>({...c,initial:[0,0],origin:'Synthetic paired measurements v1. Fixed before, after and policy values in the case source. No production or vendor results.',guide:'Read from the hollow circle to the solid dot. The peach tick is a target, not a third measurement. Select a row or sort by the distance still to go.'}));
const valid=(c,s)=>Array.isArray(s)&&s.length===2&&Number.isInteger(s[0])&&!!c.data[s[0]]&&[0,1].includes(s[1]);
function view(c,[idx,mode]){
 const items=c.data.map(([name,before,after,target],i)=>({name,before,after,target,i,gap:(target-after)*c.dir}));
 const pick=items[idx],ordered=items.slice().sort((a,b)=>b.gap-a.gap),worst=ordered[0];
 const {name,before,after,target,gap}=pick,unit=c.unit;
 const status=gap>0?`${gap} ${c.delta} ${c.dir===1?'below target':'over budget'}`:gap===0?'exactly on target':`${-gap} ${c.delta} to spare`;
 return {items,pick,ordered:mode?ordered:items,heading:name,stats:[['Before',before+unit],['After',after+unit,'#deff66'],[c.dir===1?'Minimum':'Maximum',target+unit,'#ffaf71'],['Change',(after>before?'+':'')+(after-before)+' '+c.delta],['Met target',items.filter(d=>d.gap<=0).length+' / '+items.length]],
 summary:`${name}: ${before}${unit} → ${after}${unit}, ${status}.`,hint:'○ Before   ● After   │ Target   ·   '+(c.dir===1?'Higher':'Lower')+' is better',
 controls:[{label:'Inspect',options:items.map(x=>x.name),index:idx,change:i=>[i,mode]},{label:'Order',options:['Original','Gap'],index:mode,change:i=>[idx,i]}],
 action:mode&&idx===worst.i?['Return to the first pair',c.initial]:['Find the largest shortfall',[worst.i,1]],
 columns:['Segment','Before','After','Target','Shortfall ('+c.delta+')'],rows:items.map(d=>[d.name,d.before+unit,d.after+unit,d.target+unit,Math.max(0,d.gap)])};
}
function draw(c,[idx,mode],v,g){
 const {w,h,line,text,rect,circle,act}=g,L=w<390?83:110,R=w-19,step=(h-36)/v.items.length;
 const [lo,hi]=c.axis,x=n=>L+(R-L)*(n-lo)/(hi-lo);
 for(let j=0;j<=4;j++){
  const n=lo+(hi-lo)*j/4;line(x(n),28,x(n),h-5,{'stroke-dasharray':'2 4'});text(x(n),16,n,{'font-size':11});
 }
 v.ordered.forEach(({name,i,before,after,target},k)=>{
  const y=30+step*(k+.5),hot=idx===i,color=hot?'#deff66':'#78c5ff';
  if(hot)rect(0,y-step/2,w,step,{fill:color,opacity:.055});
  text(2,y+4,name,{'text-anchor':'start','font-size':w<390?10:13,fill:hot?color:'#eef6f8'});
  line(L,y,R,y,{stroke:'#263942'});
  for(const z of [-3,0,3])line(x(before),y+z,x(after),y+z,{stroke:color,opacity:z?.4:1,'stroke-width':z?1:2});
  circle(x(before),y,6,{stroke:color,'stroke-width':2,fill:'#080e13'});circle(x(after),y,5,{fill:color});
  line(x(target),y-13,x(target),y+13,{stroke:'#ffaf71','stroke-width':2.2});
  act(rect(0,y-step/2,w,step,{fill:'transparent'}),`${name}: ${before} → ${after}, target ${target}`,[i,mode]);
 });
}
export const dumbbell={cases,view,valid,draw};