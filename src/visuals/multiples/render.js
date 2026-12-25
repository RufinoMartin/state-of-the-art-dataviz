const cases=[
 {id:'loss',title:'Validation',question:['When did validation','stop improving?'],context:'Held-out loss · nats per token',period:'10 checkpoints',key:'E',low:true,
 names:['Run A','Run B','Run C','Run D','Run E','Run F'],series:[[2.8,2.4,2.1,1.9,1.7,1.6,1.5,1.45,1.4,1.36],[2.8,2.2,1.7,1.4,1.21,1.29,1.42,1.59,1.91,2.15],[2.7,2.45,2.2,1.96,1.81,1.72,1.72,1.7,1.69,1.69],[2.9,2.5,2.1,1.8,1.6,1.44,1.35,1.29,1.32,1.47],[2.8,2.6,2.3,2.1,2,1.95,1.94,1.93,1.89,1.85],[2.7,2.5,2.36,2.18,1.96,1.76,1.6,1.48,1.28,1.19]],
 why:'Crossing curves bury the point at which each run turns. A shared scale shows which run peaked early and how much was lost by keeping the last weights.',method:'Mean negative log likelihood per token, on the same validation split with the same tokenizer at each epoch end. Lower is better. Use a separate untouched test set after choosing checkpoints; a rebound alone cannot diagnose overfitting.'},
 {id:'arrears',title:'Arrears',question:['Did delinquency peak','at the same loan age?'],context:'30+ days past due · % of original loans',period:'10 months on book',key:'M',low:false,
 names:['Jan','Feb','Mar','Apr','May','Jun'],series:[[1,2,3,4,6,7,8,8,9,10],[1,2,6,12,11,8,6,4,3,3],[1,2,3,3,3,4,4,5,5,5],[1,2,2,3,4,7,10,9,8,7],[1,3,3,4,4,6,7,7,6,6],[1,2,4,6,7,8,10,11,11,11]],
 why:'Equal loan age makes the timing of distress comparable even though cohorts started in different months. Following a single calendar-month rate mixes ages.',method:'Each origination cohort starts with 100 loans. Count loans currently at least 30 days past due at each month end, divided by the original 100. Cured loans leave the numerator. These are not cumulative defaults.'},
 {id:'load',title:'CPU peaks',question:['Was the load spike','fleet-wide?'],context:'Mean CPU utilisation · %',period:'10 five-minute intervals',key:'T',low:false,
 names:['Node 1','Node 2','Node 3','Node 4','Node 5','Node 6'],series:[[32,38,41,46,50,51,54,59,62,69],[41,39,44,46,52,94,63,47,39,34],[29,31,30,39,41,78,61,51,49,42],[55,50,46,38,32,30,35,33,39,40],[31,35,39,43,47,52,55,60,70,86],[45,41,38,44,46,83,71,68,55,52]],
 why:'A fleet mean smooths away a burst on a subset of machines. Aligning panels preserves both synchrony and which machines stayed quiet.',method:'Each observation averages busy CPU time over five minutes on one equal-size node. T01 is the first interval. A peak at the same time does not prove a common cause. Shorter spikes are not recoverable.'}
].map(c=>({...c,dates:Array.from({length:10},(_,i)=>c.key+String(i+1).padStart(2,'0')),initial:[9,0],origin:'Synthetic trajectories v1. Fixed complete series, aligned at the first observation. No interpolated values enter the calculation. Ties use the earliest observation.',guide:'The axes match across all six panels. Select a series and move the cutoff. A ring marks the '+(c.low?'minimum':'maximum')+' seen so far. The filled dot marks the cutoff. Lime identifies the selected series. Faint observations after the cutoff do not count.'}));
const valid=(c,s)=>Array.isArray(s)&&s.length===2&&s.every(Number.isInteger)&&!!c.dates[s[0]]&&!!c.names[s[1]];
function view(c,[t,i]){
 const items=c.series.map((values,k)=>{
  const extreme=(c.low?Math.min:Math.max)(...values.slice(0,t+1));
  return {name:c.names[k],k,values,extreme,at:values.indexOf(extreme),gap:+Math.abs(values[t]-extreme).toFixed(2)};
 });
 const d=items[i],lead=items.slice().sort((a,b)=>b.gap-a.gap)[0],best=c.low?'Minimum':'Peak';
 const suffix=c.low?' nats/token':'%',unit=c.low?' nats/token':' pp';
 return {items,heading:d.name,stats:[[best,d.extreme+suffix,'#ffaf71'],['First at',c.dates[d.at]],['At '+c.dates[t],d.values[t]+suffix,'#deff66'],['Distance',d.gap+unit]],
 summary:`${d.name}: ${best.toLowerCase()} of ${d.extreme}${suffix} at ${c.dates[d.at]}. At ${c.dates[t]}: ${d.values[t]}${suffix}, ${d.gap}${unit} from that ${best.toLowerCase()}.`,
 hint:`○ ${best} through ${c.dates[t]} · Shared scale: 0–${c.low?'3':c.id==='arrears'?'15%':'100%'}`,
 action:lead.k===i?[t?'Go to the first observation':'Show the final observation',[t?0:9,i]]:[c.low?'Find the largest rebound':'Find the biggest fall from peak',[t,lead.k]],
 controls:[{label:'Through',min:0,max:9,step:1,value:t,format:j=>c.dates[j],change:j=>[j,i]},{label:'Series',options:c.names,index:i,change:j=>[t,j]}],
 columns:['Series',...c.dates.slice(0,t+1),best,'First at'],rows:items.map(r=>[r.name,...r.values.slice(0,t+1),r.extreme,c.dates[r.at]])};
}
function draw(c,[t,i],v,{w,h,text,line,rect,path,circle,act}){
 const cols=w<520?2:3,W=w/cols,H=h/(6/cols),max=c.low?3:c.id==='arrears'?15:100;
 for(const {name,k,values,extreme,at} of v.items){
  const l=W*(k%cols),u=H*Math.floor(k/cols),base=u+H-22,X=j=>l+10+j*(W-20)/9,Y=n=>base-n/max*(H-53),hot=i===k,ink=hot?'#deff66':'#78c5ff';
  rect(l+2,u+2,W-4,H-4,{stroke:hot?ink:'#2b414a','stroke-opacity':.65,fill:ink,'fill-opacity':hot?.065:.012});
  text(l+9,u+19,name,{fill:hot?ink:'#eef6f8','text-anchor':'start'});text(l+W-9,u+19,values[t],{fill:ink,'text-anchor':'end'});
  for(const a of [0,.5,1])line(X(0),Y(max*a),X(9),Y(max*a),{'stroke-dasharray':'2 3'});
  const trace=arr=>arr.map((n,j)=>(j?'L':'M')+X(j)+' '+Y(n)).join('');
  const past=trace(values.slice(0,t+1));path(trace(values),{stroke:'#547080','stroke-dasharray':'3 3'});
  path(past+`L${X(t)} ${base}H${X(0)}Z`,{fill:ink,opacity:.09});path(past,{stroke:ink,'stroke-width':1.9});
  line(X(t),u+27,X(t),base,{stroke:ink,opacity:.6});circle(X(at),Y(extreme),5.6,{fill:'#080e13',stroke:'#ffaf71','stroke-width':1.5});circle(X(t),Y(values[t]),3.2,{fill:hot?'#deff66':ink});
  for(const j of [0,9])text(X(j),u+H-7,c.dates[j],{'font-size':10,'text-anchor':j?'end':'start'});
  act(rect(l,u,W,H,{fill:'transparent'}),`${name}: ${extreme} at ${c.dates[at]}`,[t,k]);
 }
}
export const multiples={cases,valid,view,draw};