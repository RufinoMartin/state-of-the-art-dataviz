import {el,byId,button,icon,previewCurve} from '../visuals/streamgraph/render.js';
import {rank,sum} from '../visuals/streamgraph/model.js';
import {fmt,periodName} from '../visuals/streamgraph/state.js';

function tableFor(c,s) {
  const scroll=el('div','scroll');scroll.tabIndex=0;
  const table=el('table'),head=table.createTHead().insertRow(),body=table.createTBody();
  const rows=rank(c,s.start,s.end);
  table.setAttribute('aria-label',`${c.unit}, ${periodName(c,s)}, ${c.period}`);
  const header=(r,t,scope)=>{const h=el('th','',t); h.scope=scope; r.append(h); return h;};
  header(head,c.id==='parks'?'Month':c.id==='support'?'Hour':'Day','col');
  for(const r of rows) if(header(head,r.name,'col') && r.i===s.solo) head.lastChild.className='chosen';
  header(head,'Total','col');
  for(let i=s.start;i<=s.end;i++) {
    const row=body.insertRow(); if(i===s.pin) row.className='pinned';
    header(row,c.labels[i],'row');
    const values=rows.map(r=>c.series[r.i].values[i]);
    values.forEach((v,j)=>row.append(el('td',rows[j].i===s.solo?'chosen':'',fmt(v))));
    row.insertCell().textContent=fmt(sum(values));
  }
  const foot=table.createTFoot().insertRow();header(foot,'Total','row');
  for(const r of rows) foot.insertCell().textContent=fmt(r.value);
  foot.insertCell().textContent=fmt(sum(rows.map(r=>r.value)));
  scroll.append(table);return scroll;
}

export function sourceView(c,files,paper,key='streamgraph') {
  const dir=`visuals/${key}/`, here=dir+'cases/'+c.id+'/';
  const choices=key==='streamgraph'?[dir+'render.js',here+'case.js',dir+'geometry.js',dir+'model.js',dir+'state.js',
    ...Object.keys(files).filter(f=>f.startsWith(here) && !f.endsWith('case.js'))]:
    [dir+'render.js',...Object.keys(files).filter(f=>f.startsWith(dir)&&f!==dir+'render.js')];
  choices.push('site/collection.js','site/app.js','site/panels.js','site/index.html',
    'site/style.css','site/glacier.css','site/collection.css','catalog.json','alternatives.json');
  const selector=el('select');selector.setAttribute('aria-label','Source file');
  const code=el('pre');code.tabIndex=0;
  for(const file of choices) selector.add(new Option(file,file));
  const download=el('a','','Save source file ↓');
  let url;
  function showFile() {
    const file=selector.value;
    code.textContent=files[file];
    if(url) URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([files[file]],{type:'text/plain;charset=utf-8'}));
    download.href=url;download.download=file.split('/').at(-1)+'.txt';
  }
  selector.onchange=showFile;showFile();
  byId('desk').addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
  paper.append(el('p','','The source used for this build. Choose the renderer, case, calculations or page. Files are shown before bundling.'),selector,code,download);
}

function rangeForm(c,s,apply) {
  const form=el('form');
  const row=el('div','formline');
  const dates=['From','Through'].map((name,i)=>{
    const lab=el('label','',name),sel=el('select');
    c.labels.forEach((text,j)=>sel.add(new Option(text,String(j))));
    sel.value=String(i===0?s.start:s.end);lab.append(sel);row.append(lab);return sel;
  });
  const submit=el('button','action','Apply range');
  const note=el('p','note','Both endpoints are included.');
  form.onchange=()=>{
    submit.disabled=+dates[1].value<+dates[0].value;
    note.textContent=submit.disabled?'The end must be at or after the start.':'Both endpoints are included.';
  };
  form.onsubmit=e=>{
    e.preventDefault();if(submit.disabled) return;
    byId('desk').close();apply(+dates[0].value,+dates[1].value);
  };
  form.append(row,submit,note);return form;
}

export function openDesk(kind,c,s,ctx) {
  const desk=byId('desk'),paper=byId('paper');
  const names={guide:'How to read',why:'Why a streamgraph?',data:'Data & sources',code:'View code',range:'Set a time range',index:'Exhibit index',about:'About the portfolio'};
  byId('deskTitle').textContent=kind==='why'&&ctx.extra?'Why this visual?':names[kind];
  desk.classList.toggle('wide',kind==='data'||kind==='code');
  paper.replaceChildren();
  const para=(text,style='')=>paper.append(el('p',style,text));
  const title=text=>paper.append(el('h3','',text));
  const compare=()=>{
    const [first,second,tradeoff]=JSON.parse(ctx.files['alternatives.json'])[c.id];
    title('Which charts are usually used instead?');
    const list=el('ul','rivals');
    for(const name of [first,second])list.append(el('li','',name));
    paper.append(list);para(tradeoff);
  };
  const link=(name,url)=>{const a=el('a','',name+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';paper.append(a);};
  if(kind==='about') {
    para('Rufino Martin   /   Business intelligence','tag');
    para('One visual. Three decisions.','lead');
    para('I work across BI and visualisation platforms. This platform-agnostic portfolio demonstrates how to choose a visual for a decision in AI, banking and engineering. Each visual has three interactive cases, with the reasoning, data and code behind it.');
    para('Real data comes from a named public source. Synthetic scenarios illustrate a particular trade-off. These are demonstrations of technique, not client results.');
    para('The alternative charts are practical starting points, not a survey of market usage. Each case explains when to keep the familiar chart and when to switch.');
    title(`${ctx.catalogue.length} ways to explore`);
    para('Scroll through the exhibits or jump from the index. Each Data & sources panel distinguishes the example data from the visual inspiration. The renderers use native SVG and JavaScript.');
    link('Data Viz Project · Chart vocabulary','https://datavizproject.com/');
    link('Dataviz Inspiration · Gallery','https://www.dataviz-inspiration.com/');
    for(const item of ctx.catalogue){
      title(item.title);
      for(const [name,url] of item.credits)link(name,url);
    }
  } else if(kind==='index') {
    ctx.gallery.index(paper);
  } else if(ctx.extra){
    const {item,v}=ctx.extra;
    para(`${c.title}   /   Synthetic   /   ${c.period}`,'tag');
    if(kind==='code')sourceView(c,ctx.files,paper,item.id);
    if(kind==='guide'||kind==='why'){
      para(kind==='guide'?v.hint:c.question.join(' '),'lead');
      para(kind==='guide'?c.guide:c.why);
      if(kind==='why')compare();
      title('Current selection');para(v.summary);
      if(kind==='guide')para('Use the controls above the chart or the highlighted suggestion below it. Reset restores this case.','note');
    }
    if(kind==='data'){
      para(v.summary,'lead');para(c.method);
      const scroll=el('div','scroll'),table=el('table');scroll.tabIndex=0;
      table.setAttribute('aria-label',c.title+' · Synthetic');
      const head=table.createTHead().insertRow(),body=table.createTBody();
      for(const col of v.columns){const cell=el('th','',String(col));cell.scope='col';head.append(cell);}
      for(const values of v.rows){
        const row=body.insertRow();values.forEach((value,i)=>{
          const cell=el(i?'td':'th','',String(value??'—'));if(!i)cell.scope='row';row.append(cell);
        });
      }
      scroll.append(table);paper.append(scroll);if(v.note)para(v.note,'note');
      title('Data generation');para(c.origin);
      if(item.id==='ranked')para('Visual inspiration: a supplied cargo dashboard combining stacked columns, ranked bars and sparklines. Original publisher unconfirmed. No screenshot or figures reused.','note');
      paper.append(button('Inspect source',()=>openDesk('code',c,s,ctx),'action'));
      title('Visual inspiration & method');for(const [name,url] of item.credits)link(name,url);
    }
  } else {
    para(`${c.title}   /   ${c.real?'Real data':'Synthetic'}   /   ${c.period}`,'tag');
    if(kind==='data') {
      para(c.unit+' · '+periodName(c,s),'lead');
      para(c.method);paper.append(tableFor(c,s));
      para('Rows cover the selected window. Columns follow the ranking. Focusing one series does not remove the other categories.','note');
      title('Source & method');para(c.origin);
      for(const [name,url] of c.links??[]) link(name,url);
      title('Visual inspiration & method');for(const [name,url] of ctx.catalogue[0].credits)link(name,url);
      if(!c.real) paper.append(button('Inspect generator',()=>{openDesk('code',c,s,ctx);const sel=paper.querySelector('select');sel.selectedIndex=1;sel.onchange();},'action'));
    } else if(kind==='guide') {
      para('Read the thickness, not the height.','lead');
      para(`Each colour follows one ${c.singular}. Its thickness at a time label is the number of ${c.unit.toLowerCase()}. A band can move upwards without growing. The full thickness is the total across all five.`);
      para('Curves join discrete observations. Shading and texture do not encode extra measurements.');
      title('Explore');
      para('Hover to inspect a time point, or tap to pin it. Drag across the chart or use Set range. Only the highlighted period counts in the ranking. Pinning a point outside your range returns to the full period.');
      para('Select a row to isolate one series on a rescaled zero baseline. Select it again to restore the stack. Use Reset to start over.');
      para('Keyboard: Tab to the time axis, move with arrows, Shift + arrow to extend, Enter to pin. Escape clears the pin.','note');
    } else if(kind==='why') {
      para(c.question.join(' '),'lead');para(c.tradeoff);
      compare();
      title('Where it can mislead');
      para('Moving baselines make small differences hard to compare. Ranks use exact sums, not the area of a smoothed curve. Compare equal-length windows before drawing conclusions about intensity.');
      para(c.method,'note');
    } else if(kind==='code') sourceView(c,ctx.files,paper);
    else if(kind==='range') paper.append(rangeForm(c,s,ctx.select));
  }
  if(!desk.open) desk.showModal();
  desk.scrollTop=0; byId('closeDesk').focus({preventScroll:true});
}