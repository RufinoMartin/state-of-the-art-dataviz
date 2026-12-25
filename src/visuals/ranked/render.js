// Each row has a total series and the share assigned to the upper segment.
const cases=[
 {id:'serving',title:'API demand',question:['What drove the','inference spike?'],context:'Thousands of LLM calls · by client',period:'12 weeks',parts:['Live','Batch'],
 names:['Assistant','Indexing','Analytics','Editor','Chat'],values:[[88,96,99,102,96,91,106,110,117,119,126,129],[30,44,30,61,33,72,236,42,45,37,48,38],[24,26,30,26,22,28,31,28,27,31,33,36],[60,65,70,72,81,84,89,94,100,109,119,130],[50,54,57,60,58,61,56,55,54,52,53,55]],shares:[5,94,65,12,2],focus:6,
 why:'A batch surge can set a record even as live demand changes little. The linked rows tell you which client to investigate before adding interactive serving capacity.',method:'Weekly calls in thousands, tagged once by client and execution mode. Calls are not unique users. The same number of calls can consume very different numbers of tokens.'},
 {id:'transfers',title:'Bank flows',question:['Which corridor led','at quarter close?'],context:'Outbound payments · CHF millions',period:'12 weeks',parts:['Standard','Instant'],
 names:['Domestic','Euro','Sterling','Dollar','Other'],values:[[90,89,97,110,96,88,92,81,85,89,108,99],[52,56,50,54,66,62,61,71,78,90,113,161],[25,30,27,24,23,22,29,25,31,34,33,38],[28,24,25,61,28,29,27,65,41,36,35,83],[12,13,10,14,16,15,16,17,13,14,15,14]],shares:[63,28,14,9,5],focus:11,
 why:'A stable domestic base and a late burst of euro payments need different liquidity planning. The end-of-period leader can differ from the usual leader.',method:'Gross amounts converted to CHF, one corridor per settled payment. The last observation is the closing week. Corridors describe synthetic destinations, not the currency of settlement. These are flows, not balances.'},
 {id:'builds',title:'CI jobs',question:['Did retries swell','the build queue?'],context:'Build attempts · by repository',period:'12 weeks',parts:['First run','Retry'],
 names:['Gateway','Mobile','SDK','Portal','Core'],values:[[186,189,179,202,201,207,205,214,206,201,206,211],[87,89,99,112,131,125,130,140,151,157,167,179],[41,52,47,44,61,51,41,308,77,69,56,58],[52,58,49,57,62,65,68,65,74,69,60,75],[103,112,109,129,131,136,145,156,164,165,176,182]],shares:[8,14,10,7,4],focus:7,
 why:'Reruns consume compute without representing new commits. Look for the shared week where the retry segment expands and a normally quiet repository jumps in rank.',method:'Count each execution attempt once. A retry reruns a prior attempt; the execution log does not identify the root cause or queue time. In the stress week 82% of SDK attempts are modelled as retries.'}
].map(c=>({...c,dates:Array.from({length:12},(_,i)=>'W'+String(i+1).padStart(2,'0')),initial:[0,0],origin:'Synthetic weekly totals v1. Apply a fixed second-segment percentage per row, except for the stated CI incident. Round that segment to the nearest displayed unit and assign the remainder to the first.',guide:'Select a week in the stacked columns. The rows below rank the same total by source. Thin lines show all twelve weeks on one scale. Select a row to see its breakdown.'}));
const valid=(c,s)=>Array.isArray(s)&&s.length===2&&s.every(Number.isInteger)&&!!c.dates[s[0]]&&!!c.names[s[1]];
function view(c,[t,i]){
 const entries=c.names.map((name,k)=>({name,k,values:c.values[k],value:c.values[k][t],parts:c.values[k].map((n,j)=>{
  const b=Math.round(n*(c.id==='builds'&&k===2&&j===c.focus?82:c.shares[k])/100);return [n-b,b];
 })}));
 const stacks=c.dates.map((_,j)=>[0,1].map(a=>entries.reduce((n,e)=>n+e.parts[j][a],0)));
 const total=stacks[t][0]+stacks[t][1],pick=entries[i],order=entries.slice().sort((a,b)=>b.value-a.value);
 const leader=j=>entries.slice().sort((a,b)=>b.values[j]-a.values[j])[0].k;
 const focus=c.focus,share=(pick.value*100/total).toFixed(1)+'%';
 return {total,order,stacks,heading:pick.name+' · '+c.dates[t],stats:[['All sources',total],['Selected',pick.value,'#deff66'],['Share',share],...c.parts.map((p,k)=>[p,pick.parts[t][k],k?'#70f3dc':'#78c5ff'])],
 summary:`${order[0].name} leads ${c.dates[t]} with ${order[0].value} of ${total}. ${pick.name}: ${pick.parts[t][1]} in the ${c.parts[1].toLowerCase()} segment out of ${pick.value}.`,
 controls:[{label:'Week',options:c.dates,index:t,change:j=>[j,i]},{label:'Source',options:c.names,index:i,change:k=>[t,k]}],
 action:t===focus&&i===leader(t)?['Compare with week one',c.initial]:['Inspect the leader in '+c.dates[focus],[focus,leader(focus)]],
 hint:'Columns: all sources · Bars: selected week · Lines: weekly totals by source',columns:['Week','Source',...c.parts,'Total'],rows:c.dates.flatMap((d,j)=>entries.map(e=>[d,e.name,...e.parts[j],e.values[j]]))};
}
function draw(c,[t,i],v,{w,h,line,text,rect,path,circle,act}){
 const lime='#deff66',blue='#78c5ff',mint='#70f3dc',L=34,dx=(w-L)/12,mid=h*.42,top=36;
 const max=Math.max(...v.stacks.map(([a,b])=>a+b)),scale=(mid-top)/max;
 for(let k=0;k<2;k++){
  const x=k*w/2+3;rect(x,7,9,9,{fill:k?mint:blue});text(x+16,16,c.parts[k],{fill:'#eef6f8','text-anchor':'start'});
 }
 text(0,top+4,max,{'text-anchor':'start','font-size':10});text(0,mid,0,{'text-anchor':'start','font-size':10});
 v.stacks.forEach(([a,b],j)=>{
  const x=L+j*dx,X=x+dx*.14,bw=dx*.72,y=mid-a*scale,Y=y-b*scale;
  for(const [pos,height,color] of [[y,a*scale,blue],[Y,b*scale,mint]]){
   rect(X,pos,bw,height,{fill:color,'fill-opacity':t===j?.8:.27,stroke:color,'stroke-width':.8});
   for(let n=4;n<height;n+=5)line(X,pos+n,X+bw,pos+n,{stroke:color,opacity:.55});
  }
  if(j===t)line(X,mid+4,X+bw,mid+4,{stroke:lime,'stroke-width':2});
  if(w>=410||j%2===0)text(x+dx/2,mid+18,c.dates[j],{'font-size':10});
  act(rect(x,24,dx,mid-2,{fill:'transparent'}),`${c.dates[j]}: ${a+b}`,[j,i]);
 });
 const bar=w<420?70:102,right=w*.61,start=right+40,step=(h-mid-27)/v.order.length,peak=Math.max(...c.values.flat());
 v.order.forEach(({name,k,value,values},r)=>{
  const y=mid+26+(r+.5)*step,ink=k===i?lime:blue;
  text(1,y+4,name,{fill:k===i?lime:'#eef6f8','font-size':w<420?10:13,'text-anchor':'start'});
  rect(bar,y-4,(right-bar)*value/peak,8,{fill:ink,opacity:.8});text(right+28,y+4,value,{'text-anchor':'end','font-size':11,fill:ink});
  const X=j=>start+(w-start-5)*j/11,Y=n=>y+step*(.38-.76*n/peak);
  path(values.map((n,j)=>(j?'L':'M')+X(j)+' '+Y(n)).join(''),{stroke:ink,'stroke-width':1.6});circle(X(t),Y(value),3.5,{fill:ink});
  act(rect(0,y-step/2,w,step,{fill:'transparent'}),name+' · '+value,[t,k]);
 });
}
export const ranked={cases,view,valid,draw};