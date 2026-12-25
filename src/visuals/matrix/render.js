// First column is a floor; remaining columns are ceilings. No composite score.
const cases=[
 {id:'models',title:'LLM choice',question:['Which model meets','all three limits?'],context:'1,000 prompts · identical replay',period:'Build review',metrics:['Pass %','P95 ms','CHF'],data:[['Aster',94,940,38],['Beryl',91,670,18],['Cobalt',88,390,11],['Dune',93,730,23],['Echo',85,280,9],['Flint',92,560,25]],limits:[[90,800,25],[90,600,20],[88,800,25]],profiles:['Standard','Fast + cheap','Relax quality'],
 method:'Binary task pass rate, p95 time to first token in milliseconds, and total CHF for the same 1,000 requests. Prices, names and evaluation results are fictional. This is not a model leaderboard.',why:'The highest-scoring model is not necessarily fast or cheap enough. Thresholds preserve hard constraints that a weighted average could trade away.'},
 {id:'rails',title:'Payments',question:['Which routes can','carry urgent payments?'],context:'Straight-through processing · time · fee',period:'Matched transfers',metrics:['STP %','P95 min','CHF'],data:[['North',99,17,3],['East',97,8,5],['South',98,12,4],['West',95,4,2],['Metro',99,6,8],['Coast',93,23,1]],limits:[[97,15,5],[97,10,5],[97,10,9]],profiles:['Routine','Urgent','Higher fee'],
 method:'One synthetic set of 10,000 eligible transfers per route. STP is the percentage settled without manual intervention. Time is the 95th percentile to settlement and CHF is a flat per-transfer fee. Availability and currency are held constant.',why:'The lowest fee can coincide with poor straight-through processing. Keep minutes, francs and rates in their own units instead of converting them into a single score.'},
 {id:'engines',title:'SQL pools',question:['Can a smaller pool','meet the query SLA?'],context:'Fixed SQL workload · 60 minutes',period:'Load test',metrics:['Jobs/h','P95 sec','CHF/h'],data:[['XS',380,27,8],['S',610,16,13],['M',890,11,20],['L',1040,9,32],['XL',1150,8,48],['XXL',1290,7,75]],limits:[[850,12,35],[850,12,24],[1000,10,24]],profiles:['Baseline','Cut spend','More jobs'],
 method:'Completed queries per hour, 95th percentile elapsed seconds for those completions, and cost per hour under the same saturated query mix. A larger pool may have diminishing returns. Queued work is not included in the percentile.',why:'Throughput can improve while hourly cost rises faster. Separate bar scales keep the test of service levels distinct from the budget decision.'}
].map(c=>({...c,initial:[0,0],origin:'Synthetic comparison v1. Fixed measurements and three decision policies in the source. Profiles change the limits, not the observations.',guide:'Read down one column at a time. Bars start at zero and scale independently by column. The tick marks the inclusive limit. A cross means the row misses that limit. Only rows meeting every limit qualify.'}));
const valid=(c,s)=>Array.isArray(s)&&s.length===2&&s.every(Number.isInteger)&&!!c.profiles[s[0]]&&!!c.data[s[1]];
function view(c,[p,i]){
 const limits=c.limits[p],checks=c.data.map(row=>limits.map((t,k)=>k?row[k+1]<=t:row[k+1]>=t));
 const pass=c.data.filter((_,j)=>checks[j].every(Boolean)).map(r=>r[0]),row=c.data[i];
 const missed=c.metrics.filter((_,k)=>!checks[i][k]);
 return {checks,limits,pass,heading:row[0]+' · '+c.profiles[p],stats:[...c.metrics.map((m,k)=>[m,row[k+1]+' '+(checks[i][k]?'✓':'×'),checks[i][k]?'#70f3dc':'#ffaf71']),['Qualify',pass.length+' / '+c.data.length]],
 summary:`${pass.length?'Qualify: '+pass.join(', '):'No option meets all limits'}. ${row[0]} ${missed.length?'misses '+missed.join(' and '):'meets every limit'}.`,
 hint:'↓ Compare within columns · Tick = limit · × Miss · ✓ Pass',
 action:['Try '+c.profiles[(p+1)%3],[(p+1)%3,i]],controls:[{label:'Policy',options:c.profiles,index:p,change:j=>[j,i]},{label:'Inspect',options:c.data.map(r=>r[0]),index:i,change:j=>[p,j]}],
 columns:['Option',...c.metrics.map((m,k)=>m+(k?' ≤ ':' ≥ ')+limits[k]),'Qualifies'],rows:c.data.map((r,j)=>[...r,checks[j].every(Boolean)?'Yes':'No'])};
}
function draw(c,[p,i],v,{w,h,line,text,rect,act}){
 const left=w<420?61:92,W=(w-left)/3,H=(h-53)/c.data.length,fs=w<420?10:12;
 const tag=(x,y,s,fill,anchor='middle')=>text(x,y,s,{'font-size':fs,fill,'text-anchor':anchor});
 const max=c.metrics.map((_,k)=>Math.max(...c.data.map(r=>r[k+1]),...c.limits.map(l=>l[k])));
 c.metrics.forEach((m,k)=>{
  const x=left+W*(k+.5);tag(x,15,m,'#eef6f8');tag(x,35,(k?'≤ ':'≥ ')+v.limits[k],'#deff66');
 });
 c.data.forEach((r,j)=>{
  const y=48+j*H,hot=j===i;
  if(hot)rect(0,y,w,H,{fill:'#deff66',opacity:.065});
  line(0,y,w,y,{});tag(1,y+H*.53,r[0],hot?'#deff66':'#eef6f8','start');
  c.metrics.forEach((m,k)=>{
   const x=left+W*k+5,L=W-12,ok=v.checks[j][k],ink=ok?'#70f3dc':'#ffaf71',end=x+L*r[k+1]/max[k],tick=x+L*v.limits[k]/max[k];
   tag(x,y+H*.39,r[k+1],ink,'start');tag(x+L,y+H*.39,ok?'✓':'×',ink,'end');
   rect(x,y+H*.55,L,9,{fill:'#243743'});rect(x,y+H*.55,end-x,9,{fill:ink,opacity:.7});
   line(x,y+H*.55,end,y+H*.55,{stroke:ink});line(tick,y+H*.55-4,tick,y+H*.55+13,{stroke:'#eef6f8','stroke-width':1.7});
  });
  act(rect(0,y,w,H,{fill:'transparent'}),r.join(' · '),[p,j]);
 });
}
export const matrix={cases,valid,view,draw};
