import {dumbbell} from '../visuals/dumbbell/render.js';
import {voronoi} from '../visuals/voronoi/render.js';
import {treemap} from '../visuals/treemap/render.js';
import {ranked} from '../visuals/ranked/render.js';
import {multiples} from '../visuals/multiples/render.js';
import {matrix} from '../visuals/matrix/render.js';
import {ternary} from '../visuals/ternary/render.js';
import {fan} from '../visuals/fan/render.js';
import {sankey} from '../visuals/sankey/render.js';
import {strips} from '../visuals/strips/render.js';
import {arcs} from '../visuals/arcs/render.js';
import {el,byId,button,icon,svg,press} from '../visuals/streamgraph/render.js';
import {encodeState} from '../visuals/streamgraph/state.js';
import {openDesk} from './panels.js';

const figureNumber=i=>String(i+1).padStart(2,'0');
const marks={
 code:'M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21',
 file:'M5 3H14L19 8V21H5ZM14 3V8H19M8 12H16M8 16H14',
 bank:'M2 8L12 3L22 8ZM3 20H21M6 10V17M12 10V17M18 10V17',
 clock:'M12 3A9 9 0 1 1 11.99 3M12 7V12L16 14',
 route:'M3 5H8Q12 5 12 10T16 15H21M17 11L21 15L17 19M3 19H6Q9 19 9 15M15 6H21M17 2L21 6L17 10',
 chip:'M5 5H19V19H5ZM9 9H15V15H9ZM8 2V5M16 2V5M8 19V22M16 19V22M2 8H5M2 16H5M19 8H22M19 16H22',
 stack:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
 chart:'M3 3V21H21M6 14L10 9L14 12L21 4',
 wallet:'M2 6H22V19H2ZM12 9A3 3 0 1 1 11.99 9M6 12H7M17 12H18',
 gate:'M3 3V21M21 3V21M3 12H21M8 7V17M16 7V17',
 pulse:'M2 13H7L10 4L14 20L17 13H22',
 box:'M3 4H21V11H3ZM3 14H21V21H3ZM6 7H9M6 17H9',
 calendar:'M3 5H21V21H3ZM3 10H21M8 2V6M16 2V6M8 15H13'
};
const figureIcons={engineering:'code',corpus:'file',liquidity:'bank',etl:'route',machining:'gate',inference:'clock',
 invoices:'file',routing:'route',payments:'wallet',automation:'code',cache:'stack',capacity:'chip',releases:'calendar',ledger:'file',training:'stack',
 evals:'code',settlement:'bank',uptime:'pulse',gpu:'chip',exposure:'bank',traffic:'route',weights:'file',storage:'stack',holdings:'wallet',
 serving:'chip',transfers:'wallet',builds:'code',loss:'chart',arrears:'calendar',load:'pulse',models:'chip',rails:'bank',engines:'box'};
const topics={
 'All':null,
 'AI / ML':'tokens corpus inference routing cache capacity training evals gpu weights serving loss models'.split(' '),
 'Finance':'support liquidity invoices payments automation ledger settlement exposure holdings transfers arrears rails'.split(' '),
 'Engineering':'engineering etl machining inference automation capacity releases uptime traffic storage builds load engines'.split(' ')
};
function drawing(surface,apply,slider){
  const w=surface.clientWidth,h=surface.clientHeight;
  const root=svg('svg',{width:w,height:h,viewBox:`0 0 ${w} ${h}`,'aria-hidden':true});
  const add=(tag,attrs,content)=>{const node=svg(tag,attrs,content);root.append(node);return node;};
  return {root,w,h,slider,
    path:(d,a)=>add('path',{d,fill:'none',...a}),
    line:(x1,y1,x2,y2,a)=>add('line',{x1,y1,x2,y2,stroke:'#2b414a',...a}),
    circle:(cx,cy,r,a)=>add('circle',{cx,cy,r,...a}),
    rect:(x,y,width,height,a)=>add('rect',{x,y,width,height,...a}),
    text:(x,y,t,a)=>add('text',{x,y,'text-anchor':'middle','font-size':12,fill:'#abc0cb',...a},String(t)),
    act(node,label,next){
      node.append(svg('title',{},String(label)));node.classList.add('pickable');
      node.addEventListener('click',()=>apply(next));
    }
  };
}

function makeFigure(ctx,item,i,model){
  const memory=new Map(),section=el('section','additional');section.dataset.visual=item.id;
  const top=el('div','topline'),name=el('div','eyebrow'),tabs=el('div','caseTabs');
  name.append(el('span','',`Fig. ${figureNumber(i)}`),el('i'),item.title);
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label',item.title+' cases');
  top.append(name,tabs);
  const question=el('h2','figureQuestion'),meta=el('div','context'),stage=el('div','workspace');
  question.id='q-'+item.id;section.setAttribute('aria-labelledby',question.id);
  const field=el('div','field'),tools=el('div','tools'),controls=el('div','controls');
  const reset=button('Reset',()=>set(c.initial),'restore');reset.prepend(icon('resetIcon'));reset.title='Reset this case';
  const surface=el('div','surface'),hint=el('p','figureHint'),side=el('aside'),stats=el('div','stats');
  const heading=el('h3'),readout=el('div','rankhead');readout.append(heading);side.append(readout,stats);
  const note=el('p','figureHint');
  if(item.id==='sankey'||item.id==='fan')side.append(note);
  tools.append(controls,reset);field.append(tools,surface,hint);stage.append(field,side);
  const finding=el('div','finding'),arrow=el('span','star','↳'),message=el('div'),summary=el('p','summary'),cta=button('',()=>set(v.action[1]),'tryCase');
  arrow.setAttribute('aria-hidden','true');summary.setAttribute('role','status');message.append(summary,cta);finding.append(arrow,message);
  const footer=document.querySelector('#exhibit footer').cloneNode(true);
  section.append(top,question,meta,stage,finding,footer);document.querySelector('main').append(section);
  let c,s,v,sliding=false;
  const inline=item.id==='strips';
  function paintFigure(){
    if(!v||!surface.clientWidth)return;
    const g=drawing(surface,set,(j,y)=>{surface.querySelectorAll('input')[j].style.top=y+'px';});
    model.draw(c,s,v,g);
    const old=surface.querySelector('svg');if(old)old.replaceWith(g.root);else surface.prepend(g.root);
  }
  function header(){
    for(const tab of tabs.children)press(tab,tab.dataset.case===c.id);
    question.replaceChildren(c.question[0]+' ',el('em','',c.question[1]));
    meta.replaceChildren(el('span','synthetic','Synthetic'),el('span','',c.context),el('span','',c.period));
  }
  function makeRange(j){
    const input=el('input');input.type='range';input.dataset.range=j;
    input.oninput=()=>{set(v.controls[j].change(+input.value),sliding?'replace':'push',true);sliding=true;};
    input.onchange=()=>{sliding=false;};input.onblur=()=>{sliding=false;};
    return input;
  }
  function syncRanges(){
    for(const input of section.querySelectorAll('[data-range]')){
      const control=v.controls[input.dataset.range];
      input.min=control.min;input.max=control.max;input.step=control.step??1;input.value=control.value;
      const value=control.format?control.format(control.value):String(control.value);
      input.setAttribute('aria-label',control.label);input.setAttribute('aria-valuetext',value);
      const output=input.parentElement.querySelector('output');if(output)output.textContent=value;
    }
  }
  function rebuild(){
    const focus=controls.contains(document.activeElement)?[...controls.querySelectorAll('button,select,input')].indexOf(document.activeElement):-1;
    controls.replaceChildren();surface.querySelectorAll('input').forEach(e=>e.remove());
    for(const [j,k] of v.controls.entries()){
      const group=el('div','setting');group.setAttribute('role','group');group.setAttribute('aria-label',k.label);
      if(k.options){
        if(k.options.length>3||k.select){
          const label=el('label','',k.label),sel=el('select');sel.setAttribute('aria-label',k.label);
          k.options.forEach((value,index)=>sel.add(new Option(value,String(index))));sel.selectedIndex=k.index;
          sel.onchange=()=>set(v.controls[j].change(sel.selectedIndex));label.append(sel);group.append(label);
        }else{
          if(v.controls.length>1)group.append(el('span','settingName',k.label));
          k.options.forEach((text,n)=>{const b=button(String(text),()=>set(v.controls[j].change(n)),'pill');press(b,k.index===n);group.append(b);});
        }
      }else if(inline){surface.append(makeRange(j));continue;}
      else{
        const label=el('label','rangeGroup',k.label);label.append(makeRange(j),el('output'));group.append(label);
      }
      controls.append(group);
    }
    // Range input retains its DOM and focus. Read the command's current state at click time.
    for(const [i,[label]] of (v.commands??[]).entries())controls.append(button(label,()=>set(v.commands[i][1]),'pill'));
    if(focus>=0)controls.querySelectorAll('button,select,input')[focus]?.focus({preventScroll:true});
  }
  function set(next,record='push',continuous=false){
    if(!model.valid(c,next))next=c.initial;
    s=next.slice();memory.set(c.id,s);
    v=model.view(c,s);section.dataset.active=c.id;
    if(!continuous)rebuild();
    syncRanges();paintFigure();
    surface.setAttribute('aria-label',c.title+' · '+v.summary);
    hint.textContent=v.hint;heading.textContent=v.heading;note.textContent=v.note??'';
    const focused=stats.contains(document.activeElement)?[...stats.children].indexOf(document.activeElement):-1;
    stats.replaceChildren(...v.stats.map(([label,value,color,nextState])=>{
      const row=Array.isArray(nextState)?button('',()=>set(nextState),'stat'):el('div','stat');
      const b=el('b','',String(value));b.style.color=color||'var(--ink)';
      row.append(el('span','',label),b);return row;
    }));
    if(focused>=0)stats.children[focused]?.focus({preventScroll:true});
    summary.textContent=v.summary;cta.textContent=v.action[0]+' →';
    if(record)publish(record);
  }
  function publish(record){
    const hash='#'+c.id+'/'+s.join(',');
    if(hash!==location.hash)history[record==='replace'?'replaceState':'pushState'](null,'',hash);
    document.title=`${c.title} · ${item.title} — State Of The Art DataViz`;
  }
  function show(target,record=true,raw=null){
    c=target;sliding=false;header();
    const next=raw===null?memory.get(c.id):/^-?\d+(,-?\d+)*$/.test(raw)&&raw.length<=180?raw.split(',').map(Number):null;
    try{
      field.hidden=side.hidden=finding.hidden=footer.hidden=false;
      section.querySelector('.caseFault')?.remove();
      set(Array.isArray(next)&&next.every(Number.isSafeInteger)&&model.valid(c,next)?next:c.initial,record);
    }catch(e){
      v=null;field.hidden=side.hidden=finding.hidden=footer.hidden=true;
      const alert=el('p','caseFault',c.title+' could not load. Choose another case or return to the index.');
      alert.setAttribute('role','alert');section.append(alert);console.error(e);
    }
  }
  for(const example of model.cases){
    const tab=button(example.title,()=>show(example));tab.dataset.case=example.id;
    const mark=svg('svg',{class:'icon',viewBox:'0 0 24 24','aria-hidden':true});mark.append(svg('path',{d:marks[figureIcons[example.id]]}));
    tab.prepend(mark);tabs.append(tab);
  }
  for(const b of footer.querySelectorAll('[data-panel]'))b.onclick=()=>openDesk(b.dataset.panel,c,s,{...ctx,extra:{item,v}});
  show(model.cases[0],false);
  new ResizeObserver(paintFigure).observe(surface);
  return {section,model,show,publish,active:()=>c};
}

export function startGallery(ctx,stream){
  const models={ternary,fan,sankey,strips,arcs,dumbbell,voronoi,treemap,ranked,multiples,matrix},items=ctx.catalogue;
  const figures=items.map((item,i)=>i?makeFigure(ctx,item,i,models[item.id]):{section:byId('exhibit'),model:{cases:ctx.collection}});
  function jump(i,focus=true){
    const section=figures[i].section;
    if(focus){section.tabIndex=-1;section.focus({preventScroll:true});}
    if(!i)window.scrollTo(0,0);else section.scrollIntoView({block:'start'});
  }
  function visit(i,target){
    byId('desk').close();const fig=figures[i];
    if(!i){
      if(target)ctx.choose(target.id);
      const {c,state}=stream(),hash=encodeState(c,state);
      if(location.hash!==hash)history.pushState(null,'',hash);
      document.title=`${c.title} · Streamgraph — State Of The Art DataViz`;
    }else if(target)fig.show(target);else fig.publish('push');
    jump(i);
  }
  figures.forEach(({section},i)=>{
    const nav=el('div','figureNav');
    if(i)nav.append(button('↑ '+items[i-1].title,()=>visit(i-1),'prevFig'));
    const next=i+1<items.length?i+1:0;
    nav.append(button(next?`Next · ${figureNumber(next)} / ${items[next].title} ↓`:'Back to the first visual ↑',()=>visit(next),'nextFig'));
    section.append(nav);
  });
  return {
    restore(key){
      const i=items.findIndex(x=>x.cases.includes(key)||x.id===key);
      if(i<1)return false;
      const fig=figures[i];byId('desk').close();
      fig.show(fig.model.cases.find(x=>x.id===key)??fig.model.cases[0],false,location.hash.slice(1).split('/').slice(1).join('/'));
      document.title=`${fig.active().title} · ${items[i].title} — State Of The Art DataViz`;
      jump(i,false);return true;
    },
    index(paper){
      const filters=el('div','topicFilter');filters.setAttribute('role','group');filters.setAttribute('aria-label','Filter index by topic');
      const counter=el('p','note');counter.setAttribute('role','status');paper.append(filters,counter);
      let topic=null;
      function chooseTopic(label){
        topic=topics[label];let count=0;
        for(const b of filters.children)press(b,b.textContent===label);
        for(const row of paper.querySelectorAll('.indexRow')){
          for(const link of row.querySelectorAll('.indexLinks button')){
            link.hidden=!!topic&&!topic.includes(link.dataset.caseId);if(!link.hidden)count++;
          }
          row.hidden=!row.querySelector('.indexLinks button:not([hidden])');
        }
        counter.textContent=`${count} cases · ${label}`;
      }
      for(const label of Object.keys(topics))filters.append(button(label,()=>chooseTopic(label),'pill'));
      figures.forEach(({section,model},i)=>{
        const row=el('div','indexRow'),pick=button('',()=>visit(i,topic?model.cases.find(x=>topic.includes(x.id)):undefined),'choice');
        const mini=section.querySelector('.surface svg,#chart svg')?.cloneNode(true);
        if(mini){
          mini.querySelectorAll('title,text,[id="cursor"]').forEach(node=>node.remove());
          mini.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
          mini.removeAttribute('width');mini.removeAttribute('height');pick.append(mini);
        }
        const name=el('span','',`${figureNumber(i)} / ${items[i].title}`);name.append(el('small','',items[i].job));
        pick.append(name,icon('arrow'));row.append(pick);
        const links=el('div','indexLinks');
        for(const target of model.cases){
          const link=button(target.title,()=>visit(i,target));link.dataset.caseId=target.id;links.append(link);
        }
        row.append(links);paper.append(row);
      });
      chooseTopic('All');
    }
  };
}