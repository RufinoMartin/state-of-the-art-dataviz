import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

test('at every sample, band thickness preserves counts without crossing', async () => {
  assert.ok(existsSync(new URL('../geometry.js',import.meta.url)), 'Missing geometry');
  const {layout,ribbon} = await import('../geometry.js');
  const series=[[2,0,10,4],[2,3,5,2],[0,0,0,0]].map(values=>({values}));
  const {bands,scale}=layout(series,400,200);
  for (let x=0;x<4;x++) for(let i=0;i<3;i++) {
    const p=bands[i][x];
    assert.ok(Math.abs((p.bottom-p.top)/scale-series[i].values[x])<1e-8);
    if(i) assert.ok(Math.abs(p.top-bands[i-1][x].bottom)<1e-8);
    assert.equal(p.x,50+100*x);
  }
  const solo=layout(series,400,200,0);
  assert.equal(new Set(solo.bands[0].map(d=>d.bottom)).size,1);
  assert.equal(solo.bands[0][1].top,solo.bands[0][1].bottom);
  for(const rows of [bands,solo.bands,layout([series[2]],300,100).bands]) {
    rows.forEach(b=>assert.match(ribbon(b),/^M(?!.*(?:Infinity|NaN)).*Z$/));
  }
});
