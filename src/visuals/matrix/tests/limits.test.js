import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('matrix respects mixed metric directions; changing a constraint alters shortlist',async()=>{
 const url=new URL('../render.js',import.meta.url);assert.ok(existsSync(url),'missing matrix');
 const {matrix:m}=await import(url);
 for(const c of m.cases){
  const a=m.view(c,c.initial),b=m.view(c,a.action[1]);
  assert.notDeepEqual(a.pass,b.pass);
  for(const v of [a,b])assert.deepEqual(v.pass,c.data.filter(r=>v.limits.every((t,j)=>j===0?r[j+1]>=t:r[j+1]<=t)).map(r=>r[0]));
 }
});
