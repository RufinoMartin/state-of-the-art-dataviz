import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('ranked volume reconciles stacked totals with category trends for every window',async()=>{
 const url=new URL('../render.js',import.meta.url);assert.ok(existsSync(url),'missing ranked trends');
 const {ranked:m}=await import(url);
 for(const c of m.cases){
  for(let i=0;i<c.dates.length;i++){
   const v=m.view(c,[i,0]);
   assert.equal(v.total,v.order.reduce((n,d)=>n+d.value,0));assert.equal(v.total,v.stacks[i][0]+v.stacks[i][1]);
   assert.ok(v.order.every((d,j)=>!j||d.value<=v.order[j-1].value));
  }
  assert.notEqual(m.view(c,c.initial).order[0].name,m.view(c,[c.focus,0]).order[0].name);
 }
});
