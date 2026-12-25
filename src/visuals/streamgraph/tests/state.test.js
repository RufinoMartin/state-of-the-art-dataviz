import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {support} from '../cases/support/case.js';
import {tokens} from '../cases/tokens/case.js';

const moduleUrl = new URL('../state.js',import.meta.url);
test('deep links keep only valid per-case windows, pins and focus',async()=>{
  assert.ok(existsSync(moduleUrl),'No URL handling');
  const {encodeState,decodeState,initial}=await import(moduleUrl);
  const c=support();
  const state={start:7,end:10,solo:1,pin:9};
  assert.deepEqual(decodeState(c,encodeState(c,state)),state);
  for (const s of ['#support/3-31/1/8','#support/xyz','#support/17-9/1/7','#support/0-5/0/99','#support/0-5/7/1','#tokens/1-4/0/1']) {
    assert.deepEqual(decodeState(c,s),initial(c));
  }
});

test('case-specific reading distinguishes total volume from the other workloads',async()=>{
  assert.ok(existsSync(moduleUrl));
  const {reading,initial}=await import(moduleUrl);
  const b=tokens();
  assert.match(reading(b,{...initial(b),start:14,end:20}),/Code assist.*rest.*(?:down|fell|fewer|−)/i);
  assert.match(reading(support(),{...initial(support()),start:17,end:20}),/Card payments.*484.*Account access.*518/);
  assert.doesNotMatch(reading(support(),{...initial(support()),start:7,end:10}),/Card payments leads/);
});

test('custom windows and single-token changes remain readable',async()=>{
  const {reading}=await import(moduleUrl);
  const b=tokens();
  for(let start=0;start<b.labels.length;start++) {
    for(let end=start;end<b.labels.length;end++) {
      for(let solo=-1;solo<b.series.length;solo++) {
        assert.doesNotMatch(reading(b,{start,end,solo}),/sold no change|\b1 (more|fewer) tokens|undefined|NaN/);
      }
    }
  }
});