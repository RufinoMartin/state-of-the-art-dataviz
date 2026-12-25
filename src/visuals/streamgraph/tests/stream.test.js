import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
const here = name => new URL('../'+name, import.meta.url);
const load = async name => {
  assert.ok(existsSync(here(name)), `Missing ${name}`);
  return import(here(name));
};
const getParks = async () => (await load('cases/parks/case.js')).parks(
  JSON.parse(readFileSync(here('cases/parks/visits.json'), 'utf8')));

test('changing only the window moves Zion from first to third', async () => {
  const {rank, validate} = await load('model.js');
  const c = validate(await getParks());
  assert.deepEqual(rank(c,0,11).map(s=>s.name), ['Zion','Yellowstone','Acadia','Joshua Tree','Everglades']);
  assert.deepEqual(rank(c,5,7).map(s=>[s.name,s.value]), [
    ['Yellowstone',2785295], ['Acadia',2272631], ['Zion',1591495], ['Joshua Tree',437824], ['Everglades',179816]]);
  assert.equal(rank(c,6,6)[0].value,975109);
  assert.throws(()=>rank(c,2,1));
  assert.throws(()=>rank(c,0,12));
  const missing = structuredClone(c);
  missing.series[0].values[2] = null;
  assert.throws(()=>validate(missing));
  const tied = structuredClone(c);
  tied.series[0].values[0] = tied.series[1].values[0];
  assert.equal(new Set(rank(tied,0,0).filter(d=>d.value===tied.series[0].values[0]).map(d=>d.rank)).size,1);
});
