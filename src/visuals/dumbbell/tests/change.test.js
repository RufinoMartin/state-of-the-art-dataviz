import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('target gap is directional and distinct from the biggest improvement',async()=>{
 const url=new URL('../render.js',import.meta.url);assert.ok(existsSync(url),'missing connected targets');
 const {dumbbell:d}=await import(url);
 for(const c of d.cases){
  const a=d.view(c,c.initial),b=d.view(c,a.action[1]);
  assert.ok(b.pick.gap>0);assert.notEqual(a.pick.name,b.pick.name);
  assert.equal(b.pick.gap,Math.max(...a.items.map(x=>x.gap)));
  for(const x of b.items)assert.ok(Math.abs(x.gap-(x.target-x.after)*c.dir)<1e-6);
 }
});
