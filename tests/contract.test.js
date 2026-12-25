import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../src/catalog.json',import.meta.url),'utf8'));

// Exercise the same control transitions that the page serialises, without a DOM.
for(const item of catalog.slice(1))test(`${item.title} · state, controls and evidence`,async()=>{
  const model=(await import(`../src/visuals/${item.id}/render.js`))[item.id];
  assert.deepEqual(model.cases.map(c=>c.id),item.cases);
  for(const c of model.cases){
    const initial=c.initial.slice();
    const check=s=>{
      assert.ok(Array.isArray(s)&&s.every(Number.isSafeInteger)&&model.valid(c,s),`${c.id} ${JSON.stringify(s)}`);
      const result=model.view(c,s);
      assert.ok(result.heading&&result.hint&&result.summary&&result.stats.length>0);
      assert.ok(result.action[0]&&model.valid(c,result.action[1]));
      assert.ok(result.rows.length&&result.rows.every(row=>row.length===result.columns.length));
      assert.doesNotMatch(JSON.stringify([result.summary,result.stats,result.rows]),/NaN|undefined|Infinity/);
      return result;
    };
    assert.ok(c.method&&c.origin&&c.guide&&c.why&&c.period&&c.context);
    assert.equal(model.valid(c,[]),false);
    assert.equal(model.valid(c,initial.map(()=>99999999)),false);
    const view=check(initial);assert.notDeepEqual(view.action[1],initial);
    const other=check(view.action[1]);assert.notDeepEqual([other.summary,other.stats],[view.summary,view.stats]);
    for(const k of view.controls){
      const ends=k.options?[0,k.options.length-1]:[k.min,k.max];
      for(const x of ends)check(k.change(x));
    }
    for(const row of view.stats)if(Array.isArray(row[3]))check(row[3]);
    assert.deepEqual(c.initial,initial);
  }
});
