import {cases} from './cases.js';

const cyan='#70f3dc', peach='#ffaf71', violet='#c19afe',lime='#deff66';
const brief=d=>new Date(d*86400000).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'});
const unique=arr=>new Set(arr).size;
function pairs(c){
  const map=new Map();
  for(const {a,b} of c.events){
    const k=`${a}:${b}`;
    if(!map.has(k))map.set(k,{id:map.size+1,a,b,count:0});
    map.get(k).count++;
  }
  return [...map.values()];
}
function valid(c,s){
  if(!Array.isArray(s)||s.length!==2||!s.every(Number.isInteger)||s[0]<0||s[0]>c.dates.length)return false;
  const d=c.dates[s[0]-1];
  return s[1]===0||pairs(c).some(p=>p.id===s[1]&&(!s[0]||p.a===d||p.b===d));
}
function view(c,s){
  const [index,route]=s,day=c.dates[index-1],bundles=pairs(c),{date}=c;
  const visible=bundles.filter(p=>!index||p.a===day||p.b===day);
  const chosen=visible.find(p=>p.id===route);
  const events=c.events.filter(e=>chosen?e.a===chosen.a&&e.b===chosen.b:!index||e.a===day||e.b===day);
  const incoming=events.filter(e=>e.b===day),outgoing=events.filter(e=>e.a===day);
  const later=events.filter(e=>e.b>e.a).length,earlier=events.filter(e=>e.b<e.a).length;
  const batches=unique(events.map(e=>e.tag)),snapshots=unique(events.map(e=>e.a));
  const atFocus=c.dates.indexOf(c.focus)+1;
  const names=['All pairs',...visible.map(p=>`${date(p.a)} → ${date(p.b)} ×${p.count}`)];
  let stats,summary;
  if(c.id==='releases'){
    stats=[['Releases',events.length,lime],['Moved later',later,cyan],['Moved earlier',earlier,peach]];
    summary=`${later} production releases moved later and ${earlier} moved earlier.`;
    if(index){
      stats.push(['Into date',incoming.length],['Out of date',outgoing.length]);
      const origins=unique(incoming.map(e=>e.a)),net=incoming.length-outgoing.length;
      summary=`${brief(day)} gained ${incoming.length} ${incoming.length===1?'release':'releases'} from ${origins} ${origins===1?'date':'dates'} and lost ${outgoing.length}. Net change: ${net>0?'+':''}${net}.`;
    }
  }
  if(c.id==='ledger'){
    const same=events.length-later-earlier;
    const prior=events.filter(e=>date(e.a).slice(0,7)>date(e.b).slice(0,7)).length;
    stats=[['Entries',events.length,lime],['Back-posted',earlier,peach],['Prior month',prior],['Same day',same,violet],['Future dated',later,cyan]];
    const lag=Math.max(0,...(index?outgoing:events).map(e=>e.a-e.b));
    const retro=outgoing.filter(e=>date(e.a).slice(0,7)>date(e.b).slice(0,7)).length;
    summary=`${earlier} of ${events.length} entries point back in time. ${prior} cross into a prior month.`;
    if(index){
      const scope=events.length===1?'1 entry touches':`${events.length} entries touch`;
      const detail=outgoing.length?`Of ${outgoing.length} posted that day, ${retro} ${retro===1?'affects':'affect'} prior months. Longest lookback: ${lag} ${lag===1?'day':'days'}.`:'None were posted that day.';
      summary=`${scope} ${brief(day)}. ${detail}`;
    }
  }
  if(c.id==='training'){
    const runs=unique(events.map(e=>e.b)),age=Math.max(...events.map(e=>e.b-e.a));
    const batchCount=`${batches} distinct ${batches===1?'batch':'batches'}`;
    stats=[['Batch uses',events.length,lime],['Distinct batches',batches,cyan],['Snapshot dates',snapshots,violet],['Training runs',runs],['Max age',age+' days']];
    summary=`${index?'Snapshot '+brief(day)+': ':''}${batchCount} across ${runs} training ${runs===1?'run':'runs'}.`;
    if(incoming.length)summary=`The ${brief(day)} run used ${batchCount} from ${snapshots} snapshot dates. The oldest snapshot was ${age} days old.`;
    if(chosen)summary=`${date(chosen.a)} → ${date(chosen.b)} · ${batchCount} · ${age} days between snapshot and run.`;
  }
  if(chosen&&c.id!=='training'){
    const days=Math.abs(chosen.a-chosen.b);
    summary=`${date(chosen.a)} → ${date(chosen.b)} · ${chosen.count} ${chosen.count===1?'record':'records'} · ${days?days+(days===1?' day ':' days ')+(chosen.a<chosen.b?'later':'earlier'):'same day'}. Open Data & sources for the individual records.`;
  }
  const scope=c.id==='training'?(incoming.length?'Run':'Snapshot'):'Both ends';
  return {bundles,visible,chosen,batches,snapshots,summary,heading:chosen?'Selected pair':index?scope+' · '+date(day):'All dates',stats,
    controls:[{label:'Date',options:['All dates',...c.dates.map(date)],index,change:i=>[i,0]},
      {label:'Route',options:names,index:1+visible.findIndex(p=>p.id===route),change:i=>[index,i?visible[i-1].id:0],select:true}],
    action:index===atFocus&&!route?['Show all dates',[0,0]]:[`Trace ${c.id==='releases'?'the window':c.id==='ledger'?'the close':'snapshot'} · ${date(c.focus)}`,[atFocus,0]],
    columns:['Event',c.from,c.to,'Days',c.id==='training'?'Batch ID':'Type'],rows:events.map(e=>[e.id,date(e.a),date(e.b),e.b-e.a,e.tag]),
    hint:'Select a date or curve · Arrow = direction · Route lists pair counts',
    note:'Days are signed: destination minus origin. A date includes both ends; a route restricts the table to that exact pair.'};
}
function draw(c,s,v,g){
  const {w,h,text,line,circle,path,act}=g,{dates,date}=c;
  const low=dates[0],high=dates.at(-1),pad=w<480?18:32;
  const training=c.id==='training';
  const x=d=>pad+(w-2*pad)*(d-low)/(high-low),middle=h*(training?.78:.51);
  const top=training?'SNAPSHOT → RUN':'LATER →';
  const tag=(X,Y,t,color,anchor='start')=>text(X,Y,t,{'text-anchor':anchor,'font-size':11,fill:color});
  tag(2,15,top,cyan);if(!training)tag(2,h-5,'← EARLIER',peach);
  const n=Math.min(Math.floor((w-20)/85),8);
  for(let i=0;i<=n;i++){
    const d=Math.round(low+(high-low)*i/n),X=x(d);
    line(X,35,X,h-35,{stroke:'#263942','stroke-dasharray':'2 5'});
    tag(X,32,brief(d),'#abc0cb',!i?'start':i===n?'end':'middle');
  }
  if(c.id==='ledger'){
    for(const d of [c.focus-30,c.focus+1])line(x(d),38,x(d),h-35,{stroke:'#7897a8','stroke-dasharray':'3 3'});
    tag(x(c.focus+1)-3,h-5,'MAR | APR','#abc0cb','end');
  }
  const selected=dates[s[0]-1],active=v.chosen?[v.chosen]:v.visible;
  const connected=new Set(active.flatMap(p=>[p.a,p.b]));
  if(selected!=null){line(x(selected),41,x(selected),h-30,{stroke:lime,'stroke-dasharray':'4 5',opacity:.65});tag(w-3,15,date(selected),lime,'end');}
  line(pad,middle,w-pad,middle,{stroke:'#577781','stroke-width':1.2});
  const ordered=[...v.bundles].sort((a,b)=>Number(active.includes(a))-Number(active.includes(b))||Math.abs(b.a-b.b)-Math.abs(a.a-a.b));
  for(const p of ordered){
    const {a,b,count}=p,dir=Math.sign(b-a),xa=x(a),xb=x(b),mid=(xa+xb)/2;
    const on=active.includes(p),hue=v.chosen===p?lime:dir>0?cyan:dir<0?peach:violet;
    const rise=dir*(25+Math.sqrt(Math.abs(a-b)/(high-low))*((dir>0?middle-47:h-middle-33)-25));
    const y=middle-rise,control=middle-4*rise/3;
    const d=dir?`M${xa},${middle} C${xa},${control} ${xb},${control} ${xb},${middle}`:`M${xa},${middle} a7,9 0 1,1 .01,0`;
    const style={stroke:hue,opacity:on?.86:.085,'stroke-width':on?1.55:.85};
    if(on)path(d,{stroke:hue,'stroke-width':6,opacity:.065});
    path(d,style);
    if(on&&dir)path(`M${mid-4*dir} ${y-3.5}L${mid+4*dir} ${y}L${mid-4*dir} ${y+3.5}Z`,{fill:hue});
    const target=path(d,{stroke:'transparent','stroke-width':10,'pointer-events':'stroke'});
    act(target,`${date(a)} → ${date(b)} · ${count}`,v.chosen===p?[s[0],0]:[v.visible.includes(p)?s[0]:0,p.id]);
  }
  dates.forEach((d,i)=>{
    const on=d===selected,ink=on?lime:connected.has(d)?'#eef6f8':'#485960';
    circle(x(d),middle,on?6:3,{fill:on?lime:'#080e13',stroke:ink,'stroke-width':1.5});
    act(circle(x(d),middle,Math.min(11,(w-2*pad)/(high-low)*.5*(c.id==='ledger'?1:7)+3),{fill:'transparent'}),date(d),[on?0:i+1,0]);
  });
  if(training) {tag(pad,h-14,'SNAPSHOTS',cyan);tag(w-pad,h-14,'TRAINING RUNS',lime,'end');}
  else if(v.visible.some(p=>p.a===p.b))tag(w-2,h-22,'○ SAME DAY',violet,'end');
}
export const arcs={cases,view,draw,valid};