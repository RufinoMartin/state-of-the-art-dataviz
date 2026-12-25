// Run in an isolated, freshly opened build, at each target width. This
// exercises the displayed content, not physical touches or comprehension.
(()=>{
 const $=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>[...root.querySelectorAll(s)];
 const issues=[],cases=[],panels=[],actions=[],files=JSON.parse($('#sources').textContent);
 const catalog=JSON.parse(files['catalog.json']);
 const check=(ok,...msg)=>{if(!ok)issues.push(msg);};
 const bg=node=>getComputedStyle(node).backgroundColor;
 const sections=all('main>section');
 const answers={tokens:/1,692.*314/,support:/Account access.*518.*Card payments.*484/,storage:/History.*63.3%.*Serving/,gpu:/Serving.*40.0%.*30.0%/,corpus:/39%.*36%/,inference:/2 of 12/,routing:/134.*112/,training:/3 distinct batches.*5 training runs/,evals:/69%.*78%.*16 pp/,models:/No option meets all limits/};
 check($('button[data-case=tokens]').ariaPressed==='true','opening case');
 check(sections.length===catalog.length,'section count',sections.length);
 for(const [i,section] of sections.entries()){
   const tabs=all('button[data-case]',section),item=catalog[i];
   check(JSON.stringify(tabs.map(t=>t.dataset.case))===JSON.stringify(item.cases),item.id,'case ids');
   for(const tab of tabs){
     tab.click();const id=tab.dataset.case;
     const pick=s=>$(s,section);
     const reset=pick('.restore,#reset'),summary=pick('.summary,#insight');
     reset.click();cases.push(id);
     check(tab.ariaPressed==='true'&&!pick('.caseFault'),id,'case loaded');
     check(pick('.context span').textContent===(id==='parks'?'Real data':'Synthetic'),id,'provenance');
     const snapshot=()=>[summary.textContent,pick('.surface svg,#chart svg')?.innerHTML,pick('aside').innerText];
     const before=snapshot();check(before[1]?.length>120,id,'empty chart');
     pick('.tryCase,#try').click();const after=snapshot();actions.push([id,location.hash,after[0]]);
     check(after[0]!==before[0]||after[2]!==before[2],id,'no feedback');
     check(after[1]!==before[1],id,'no plot change');
     if(answers[id])check(answers[id].test(after[0]),id,'unexpected finding',after[0]);
     check(location.hash.startsWith('#'+id+'/'),id,'route');
     if(id==='invoices')check(pick('aside').innerText.includes('Each row uses its own full intake.'),id,'percentage base');
     for(const control of all('footer [data-panel]',section)){
       control.click();const kind=control.dataset.panel,d=$('#desk');panels.push([id,kind]);
       check(d.open&&bg(d)===bg(document.documentElement)&&bg($('.paperHead'))===bg(d),id,kind,'panel');
       check(d.scrollWidth<=d.clientWidth+1,id,kind,'panel width');
       check($('#paper').textContent.length>45&&!/undefined|\bNaN\b/.test(kind==='code'?'':$('#paper').textContent),id,kind,'panel text');
       if(kind==='why'){
          const expected=JSON.parse(files['alternatives.json']??'{}')[id];
          check(expected?.length===3&&expected.every(t=>$('#paper').textContent.includes(t)),id,'case alternatives');
          check($('#paper').textContent.includes('Which charts are usually used instead?'),id,'comparison heading');
       }
       if(kind==='data'){
          check(all('tbody tr',d).length>0,id,'rows');
          check(all('tbody tr',d).every(row=>row.cells.length===$('thead tr',d).cells.length),id,'columns');
          check(!!$('a[href^="https://"]',d),id,'credits');
       }
       if(kind==='code'){
          const sel=$('#paper select');check(sel.value==='visuals/'+item.id+'/render.js',id,'renderer');
          for(const opt of sel.options){sel.value=opt.value;sel.onchange();check(files[sel.value]&&$('pre',d).textContent===files[sel.value],id,sel.value);}
       }
       $('#closeDesk').click();
     }
     const layout=phase=>{
       for(const e of all('.caseTabs,.topline,.setting,.controls,.tools,.figureQuestion,.stat,.surface,.summary,footer,.context',section)){
          check(e.scrollWidth<=e.clientWidth+2,id,phase,e.className,e.scrollWidth-e.clientWidth);
       }
       const plot=pick('.surface svg,#chart svg');if(!plot)return;
       const bounds=plot.getBoundingClientRect();
       const seen=[];
       for(const t of all('text',plot)){
          const r=t.getBoundingClientRect();if(!r.width||!r.height)continue;
          check(r.left>=bounds.left-4&&r.right<=bounds.right+4&&r.top>=bounds.top-4&&r.bottom<=bounds.bottom+4,id,phase,'label',t.textContent);
          for(const [label,b] of seen){
            const x=Math.min(b.right,r.right)-Math.max(b.left,r.left),y=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top);
            check(x<=2||y<=2,id,phase,'overlap',label,t.textContent,Math.round(x),Math.round(y));
          }
          seen.push([t.textContent,r]);
       }
       check(!/NaN|Infinity|undefined/.test(plot.outerHTML),id,phase,'invalid SVG');
     };
     layout('action');reset.click();layout('default');
     check(summary.textContent===before[0],id,'reset');
   }
 }
 check(document.documentElement.scrollWidth<=innerWidth+1,'page width');
 $('[data-panel=index]').click();check(all('.indexRow').length===catalog.length&&all('.indexLinks button').length===cases.length,'index');
 check(all('.indexRow .choice>svg:not(.icon)').length===catalog.length,'missing chart preview');
 const filters=all('.topicFilter button');check(filters.length===4,'topic controls');
 if(filters.length){
   filters[1].click();const visible=all('.indexLinks button').filter(b=>b.getClientRects().length).map(b=>b.dataset.caseId);
   check(visible.includes('tokens')&&visible.includes('loss')&&!visible.includes('parks'),'AI filter');
   for(const [n,require,exclude] of [[2,'exposure','loss'],[3,'builds','exposure']]){
      filters[n].click();const ids=all('.indexLinks button').filter(b=>b.getClientRects().length).map(b=>b.dataset.caseId);
      check(ids.includes(require)&&!ids.includes(exclude),'topic '+n);
   }
   filters[0].click();check(all('.indexLinks button').filter(b=>b.getClientRects().length).length===cases.length,'restore topics');
 }
 $('#closeDesk').click();
 check(panels.length===cases.length*4&&new Set(panels.map(x=>x.join(':'))).size===panels.length,'panel coverage');
 return {width:innerWidth,cases,panels,actions,issues};
})()
