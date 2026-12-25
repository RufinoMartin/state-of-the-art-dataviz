import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('small multiples show observed extrema only up to selected checkpoint',async()=>{
 const url=new URL('../render.js',import.meta.url);assert.ok(existsSync(url),'missing multiples');
 const {multiples:m}=await import(url);
 for(const c of m.cases)for(let t=0;t<c.dates.length;t++){
  for(const d of m.view(c,[t,0]).items){
   assert.equal(d.extreme,(c.low?Math.min:Math.max)(...d.values.slice(0,t+1)));
   assert.equal(d.values[d.at],d.extreme);assert.ok(d.at<=t);
  }
 }
});
