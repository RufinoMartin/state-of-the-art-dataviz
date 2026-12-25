import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const mod=new URL('../render.js',import.meta.url);
test('automation: 2 minutes saved, less exception handling; reject a zero or negative return',async()=>{
  assert.ok(existsSync(mod),'Missing sensitivity model');
  const {strips}=await import(mod),[c]=strips.cases;
  assert.equal(c.solve([8000,10,5]).result,0);
  assert.equal(c.solve([8000,10,5]).threshold,8000);
  assert.equal(c.solve([10000,20,10]).threshold,null);
  assert.equal(c.solve([20000,30,10]).result,-32000);
});
test('prompt cache: input-only discount with fixed fee; no repeats means no savings',async()=>{
  const {strips}=await import(mod),c=strips.cases[1];
  assert.equal(c.solve([1000,50,60]).result,0);
  assert.equal(c.solve([1000,0,60]).threshold,null);
  assert.equal(c.solve([1000,25,60]).threshold,2000);
});
test('GPU capacity: successful jobs must fit in a fixed window',async()=>{
  const {strips}=await import(mod),c=strips.cases[2];
  assert.equal(c.solve([4,50,720]).result,0);
  assert.equal(c.solve([4,25,720]).threshold,8);
  assert.equal(c.solve([4,0,720]).threshold,null);
});
test('pin is independent of input changes; every reported threshold is minimal',async()=>{
 const {strips}=await import(mod);
 for(const c of strips.cases){
   const s=c.initial,v=strips.view(c,s),next=v.controls[0].change(c.inputs[0].min);
   assert.ok(strips.valid(c,next));assert.deepEqual(next.slice(3),s.slice(3));
   assert.ok(!strips.valid(c,[-1]));assert.equal(strips.view(c,next).reference,v.reference);
   for(let j=c.inputs[1].min;j<=c.inputs[1].max;j+=c.inputs[1].step) {
     const {threshold:t}=c.solve([0,j,s[2]]);if(t===null) continue;
     assert.ok(c.solve([t,j,s[2]]).result>=-1e-8);
     assert.ok(c.solve([t-1,j,s[2]]).result<0);
   }
 }
});
