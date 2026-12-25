import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const mod=new URL('../render.js',import.meta.url);
test('each selected date returns exactly its incident records and each bundle expands to its own events',async()=>{
 assert.ok(existsSync(mod),'Missing temporal arcs');
 const {arcs}=await import(mod);
 for(const c of arcs.cases){
   const all=arcs.view(c,c.initial);
   assert.equal(all.rows.length,c.events.length);
   assert.equal(new Set(c.events.map(r=>r.id)).size,c.events.length);
   assert.ok(all.bundles.some(b=>b.count>1));
   for(const [i,date] of c.dates.entries()){
     const v=arcs.view(c,[i+1,0]);
     assert.equal(v.rows.length,c.events.filter(e=>e.a===date||e.b===date).length);
     for(const b of v.visible){
       assert.equal(arcs.view(c,[i+1,b.id]).rows.length,b.count);
       assert.ok(arcs.valid(c,[i+1,b.id]));
     }
   }
   assert.ok(!arcs.valid(c,[0,9999]));
 }
});
test('production windows distinguish net additions from moves in either direction',async()=>{
 const {arcs}=await import(mod),[c]=arcs.cases;
 const all=arcs.view(c,c.initial);
 assert.deepEqual(all.action[1],[7,0]);
 const window=arcs.view(c,all.action[1]);
 assert.equal(c.date(c.focus),'2026-07-15');
 assert.deepEqual(window.stats.map(r=>r[1]),[23,14,9,19,4]);
 assert.match(window.summary,/15 Jul.*19 releases from 6 dates.*4.*net.*\+15/i);
 assert.equal(window.rows.filter(r=>r[2]==='2026-07-15').length,19);
 assert.ok(c.events.every(e=>e.a!==e.b));
});
test('same-day postings count once and close-day findings restrict to postings',async()=>{
 const {arcs}=await import(mod),[,l]=arcs.cases;
 assert.ok(l.events.some(e=>e.a===e.b));
 const close=arcs.view(l,arcs.view(l,l.initial).action[1]);
 assert.ok(close.summary.includes(`${close.rows.length} entries touch`));
 assert.match(close.summary,/34 posted that day, 3 affect prior months/);
});
test('training lineage distinguishes batch reuse from the number of affected runs',async()=>{
 const {arcs}=await import(mod),c=arcs.cases[2];
 assert.deepEqual(arcs.cases.map(c=>c.id),['releases','ledger','training']);
 const all=arcs.view(c,c.initial);
 assert.deepEqual(all.action[1],[3,0]);
 assert.equal(c.date(c.focus),'2026-06-15');
 assert.deepEqual(all.columns,['Event','Snapshot','Run date','Days','Batch ID']);
 assert.ok(all.rows.every(r=>r[3]>0));
 assert.equal(new Set(all.rows.map(r=>r[2]+':'+r[4])).size,all.rows.length);
 const snapshot=arcs.view(c,all.action[1]);
 assert.deepEqual(snapshot.stats.map(r=>r[1]),[9,3,1,5,'63 days']);
 assert.match(snapshot.summary,/15 Jun.*3 distinct batches.*5 training runs/);
 const pair=snapshot.visible.find(p=>c.date(p.b)==='2026-07-27');
 const run=arcs.view(c,[3,pair.id]);
 assert.deepEqual(run.rows.map(r=>r[4]),['B05','B06','B07']);
 assert.match(run.summary,/3 distinct batches.*42 days/);
 assert.equal(run.controls[0].label,'Date');
 const labels=[],mark=()=>({});
 arcs.draw(c,[3,0],snapshot,{w:320,h:360,line:mark,path:mark,circle:mark,
   text:(x,y,t)=>labels.push(t),act:(_,label,state)=>assert.ok(arcs.valid(c,state),label)});
 assert.ok(labels.includes('SNAPSHOT → RUN'));
 assert.ok(labels.includes('1 Jun'));
});
