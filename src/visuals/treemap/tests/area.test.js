import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('treemap conserves leaf area without overlaps in both scopes',async()=>{
 const url=new URL('../render.js',import.meta.url);assert.ok(existsSync(url),'missing treemap');
 const {treemap:m}=await import(url);
 const [,storage,holdings]=m.cases;
 const lake=m.view(storage,storage.initial);
 assert.match(lake.summary,/Raw.*170 TB.*Serving.*95 TB/);
 assert.match(m.view(storage,lake.action[1]).summary,/History.*63.3%.*Serving/);
 assert.match(m.view(holdings,holdings.initial).summary,/Nova.*240.*Energy.*200/);
 for(const c of m.cases)for(const w of [280,510,1100])for(const scope of [0,1,2,3]){
  const v=m.view(c,[scope,scope?3*(scope-1):0]),boxes=m.tiles(v,w,350);
  assert.equal(boxes.length,scope?3:9);
  assert.equal(boxes.reduce((n,b)=>n+b.value,0),v.total);
  for(const b of boxes){
   assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w+.001&&b.y+b.h<=350.001);
   assert.ok(Math.abs(b.w*b.h/w/350-b.value/v.total)<1e-8);
   for(const a of boxes)if(a!==b)assert.ok(a.x+a.w<=b.x+.001||b.x+b.w<=a.x+.001||a.y+a.h<=b.y+.001||b.y+b.h<=a.y+.001);
  }
 }
});
