import {cases} from './cases.js';

const lime='#deff66', ice='#78c5ff', coral='#ffaf71';
const display=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format;
function valid(c,s){
  return Array.isArray(s)&&s.length===6&&s.every((v,i)=>{
    const {min,max,step}=c.inputs[i%3];
    return Number.isInteger(v)&&v>=min&&v<=max&&(v-min)%step===0;
  });
}
function view(c,s){
  const current=s.slice(0,3),saved=s.slice(3),ref=c.solve(saved),live=c.solve(current);
  const controls=c.inputs.map((input,i)=>({...input,value:s[i],change:n=>s.map((v,j)=>j===i?n:v)}));
  const curves=controls.map(({min,max,step,change})=>Array.from({length:(max-min)/step+1},(_,j)=>{
    const x=min+j*step;return [x,c.solve(change(x)).result];
  }));
  const values=[0,ref.result,...curves.flat().map(p=>p[1])];
  const lo=Math.min(...values),hi=Math.max(...values),amount=v=>display(v)+' '+c.unit;
  const same=current.every((v,i)=>v===c.base[i]),threshold=live.threshold;
  const header=c.inputs.map(f=>f.label);
  const row=(label,x)=>{const out=c.solve(x);return [label,...x.slice(0,3).map((v,i)=>controls[i].format(v)),amount(out.result),out.threshold??'No solution'];};
  // Only format hundreds of detailed rows when the data panel is requested.
  function table(){
    const rows=[row('Current',current),row('Pinned',saved)];
    curves.forEach((curve,i)=>{for(const [x] of curve)rows.push(row(header[i],controls[i].change(x)));});
    return rows;
  }
  return {controls,curves,lo,hi,reference:ref.result,live,heading:'Decision margin',
    hint:`Shared scale: ${display(lo)} to ${amount(hi)} · ○ pinned · ● current`,
    stats:[['Current',amount(live.result),live.result>=0?lime:coral],['Pinned',amount(ref.result),ice],['Difference',amount(live.result-ref.result)],
      [c.thresholdLabel,threshold==null?'No solution':display(threshold),threshold==null||threshold>c.inputs[0].max?coral:lime],live.detail],
    summary:c.explain(live),action:same?[c.cta,[...c.challenge,...saved]]:['Return to the starting inputs',[...c.base,...saved]],
    commands:[['Pin current',[...current,...current]],['Recall pin',[...saved,...saved]]],
    columns:['Varying',...header,'Margin',c.thresholdLabel],get rows(){return table();},
    note:'Rows after the two scenarios vary just the named input. Outputs are shown to two decimal places at most. Thresholds use unrounded values.'};
}
function draw(c,s,v,g){
  const {w,h,text,path,line,circle}=g, row=h/3, left=12, right=w-12,small=w<420;
  const spread=v.hi-v.lo||1;
  v.curves.forEach((points,i)=>{
    const top=row*i+29, bottom=row*(i+1)-33,control=v.controls[i];
    const x=n=>left+(n-control.min)/(control.max-control.min)*(right-left);
    const y=n=>bottom-(n-v.lo)/spread*(bottom-top);
    const label=(x,y,t,anchor,fill,size)=>text(x,y,t,{'text-anchor':anchor,fill,'font-size':size});
    label(left,row*i+15,control.label,'start','#eef6f8',small?12:14);
    label(right,row*i+15,control.format(s[i]),'end',lime,small?12:14);
    for(let j=0;j<=10;j++){
      const X=left+(right-left)*j/10;line(X,top,X,bottom,{stroke:'#263942','stroke-dasharray':'2 5'});
    }
    const count=Math.min(points.length-1,Math.floor(w/5));
    for(let j=0;j<=count;j++){
      const [a,b]=points[Math.round(j*(points.length-1)/count)];
      line(x(a),y(0),x(a),y(b),{stroke:b<0?coral:'#70f3dc','stroke-width':2,opacity:.44});
    }
    line(left,y(0),right,y(0),{stroke:'#b9d3de','stroke-dasharray':'4 4',opacity:.8});
    path(points.map(([a,b],idx)=>`${idx?'L':'M'}${x(a).toFixed(2)} ${y(b).toFixed(2)}`).join(''),{stroke:'#b4e5f5','stroke-width':1.45});
    const X=x(s[i]),Y=y(v.live.result);
    line(X,top-4,X,bottom+10,{stroke:lime,'stroke-width':1.4});
    circle(x(s[i+3]),y(v.reference),7,{fill:'#080e13',stroke:ice,'stroke-width':1.6});
    circle(X,Y,4.5,{fill:lime,stroke:'#080e13','stroke-width':1.3});
    label(left,row*(i+1)-3,control.format(control.min),'start','#abc0cb',11);
    label(right,row*(i+1)-3,control.format(control.max),'end','#abc0cb',11);
    if(g.slider)g.slider(i,bottom+11);
  });
}
export const strips={cases,view,draw,valid};
