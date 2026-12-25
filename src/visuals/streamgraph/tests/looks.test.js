import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parks} from '../cases/parks/case.js';
import {support} from '../cases/support/case.js';
import {tokens} from '../cases/tokens/case.js';
import {rank} from '../model.js';

const raw=JSON.parse(readFileSync(new URL('../cases/parks/visits.json',import.meta.url),'utf8'));
const cases=[parks(raw),support(),tokens()];

test('every case uses its approved Glacier palette without a review URL',()=>{
  const expected={
    parks: ['#78c5ff','#70f3dc','#e0ff65','#ffaf71','#c19afe'],
    support: ['#c1a3ff','#9de9ff','#cefc5b','#ffbd6b','#5af7d9'],
    tokens: ['#c3a1ff','#d5fe66','#77c1ff','#ffaf70','#75fadd']
  };
  for(const c of cases) assert.deepEqual(c.palette,expected[c.id],c.id);
});

test('the linked ranking keeps series colours when the leader changes',()=>{
  const parkLeaders=['#e0ff65','#70f3dc','#78c5ff'];
  for(const c of cases) {
    const leaders=c.presets.map(([,a,b])=>c.palette[rank(c,a,b)[0].i]);
    assert.ok(new Set(leaders).size>1,c.id);
    if(c.id==='parks') assert.deepEqual(leaders,parkLeaders);
  }
});