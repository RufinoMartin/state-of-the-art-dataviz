import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {rank, validate} from '../model.js';
for (const id of ['support','tokens']) {
  test(id+': reproducible scenario with a contrasting period', async () => {
    const file = new URL(`../cases/${id}/case.js`,import.meta.url);
    assert.ok(existsSync(file), 'Case missing: '+id);
    const generator = (await import(file))[id];
    const c=validate(generator());
    assert.deepEqual(c,generator());
    assert.equal(c.real,false);
    const [a,b] = c.presets.slice(1).map(([,lo,hi])=>rank(c,lo,hi));
    if(id==='support') {
      assert.equal(a[0].name,'Account access');
      assert.equal(b[0].name,'Card payments');
    } else {
      const rest = rows => rows.filter(r=>r.name!=='Code assist').reduce((t,r)=>t+r.value,0);
      assert.equal(a[0].name,'Code assist');
      assert.ok(a[0].value > 2*b.find(r=>r.name==='Code assist').value);
      assert.ok(rest(a) < rest(b));
    }
  });
}