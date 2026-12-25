import test from 'node:test';
import assert from 'node:assert/strict';
import { ternary } from '../render.js';

const {cases, valid, view} = ternary;
const [engineering, corpus, liquidity] = cases;

test('all selectable states produce usable controls, a different action and traceable table rows', () => {
  for (const c of cases) for (let i=0; i<c.records.length; i++) for (let j=0; j<c.records.length; j++) {
    for (const s of c === corpus ? [[i,j,0],[i,j,1]] : [[i,j]]) {
      const v = view(c,Object.freeze(s));
      assert.ok(v.heading && v.summary && v.note && v.hint);
      assert.ok(v.action[0] && valid(c, v.action[1]));
      assert.notDeepEqual(s,v.action[1]);
      assert.equal(v.controls.length,s.length);
      v.controls.forEach((ctrl,index) => {
        assert.equal(ctrl.value ?? ctrl.index, s[index]);
        if (ctrl.format) assert.equal(ctrl.format(i), c.records[i][0]);
        const end = ctrl.max ?? ctrl.options.length-1;
        for (let n=0; n<=end; n++) assert.deepEqual(ctrl.change(n), s.with(index,n));
      });
      assert.equal(v.rows.length,c.records.length);
      assert.ok(v.rows.every(r => r.length === v.columns.length));
      assert.ok(v.rows[i].includes(i===j ? 'Current + Pinned' : 'Current'));
      for (const [name,value,,state] of v.stats) {
        assert.ok(name && typeof value==='string');
        if (state) assert.deepEqual(state,[j,i,...s.slice(2)]);
      }
    }
  }
});

test('two sprint pins distinguish a falling feature share from falling hours', () => {
  const v = view(engineering, Object.freeze([...engineering.initial]));
  assert.deepEqual(v.points[8].shares, [42, 24, 34]);
  assert.match(v.summary, /Features.*72%.*42%.*288.*336/i);
  assert.deepEqual(v.stats.slice(0, 4).map(r => r[1]), ['42% · 336 h', '24% · 192 h', '34% · 272 h', '800 h']);
  assert.deepEqual(v.controls[0].change(3), [3, 0]);
  assert.deepEqual(v.controls[1].change(2), [8, 2]);
  const other = view(engineering, v.action[1]);
  assert.match(other.summary, /Features.*72%.*35%.*288.*210/i);
  assert.deepEqual(other.action[1], engineering.initial);
  assert.deepEqual(v.rows[8].slice(0, 5), engineering.records[8]);
});

test('zero, incomplete, negative and unreconciled raw records never become points', () => {
  const records = [
    ['a', 0, 0, 0, 0], ['b', 30, 10, null, 20], ['c', 30, 20, -1, 11],
    ['d', 10000, 5000, 3000, 1999], ['e', 10, 5, 5], ['f', 10, 5, 5, 0, 0],
    ['g', 10, 5, 5, 0]
  ];
  const v = view({...engineering, records}, [0, 6]);
  assert.deepEqual(v.points.slice(0, 6), Array(6).fill(null));
  assert.deepEqual(v.points[6].shares, [50, 50, 0]);
  assert.doesNotMatch(JSON.stringify(v), /NaN|Infinity|undefined/);
});

test('corpus: compare token shares, including batches exactly at either limit', () => {
  const v = view(corpus, corpus.initial);
  assert.deepEqual(v.zone, []);
  assert.deepEqual(corpus.parts, ['Web', 'Code', 'Books']);
  assert.deepEqual(corpus.target, [50, 30, 20]);
  assert.equal(v.stats[3][1], '600 M tokens');
  assert.match(v.summary, /B12.*within/i);
  assert.match(v.note, /50% Web.*30% Code.*20% Books.*±6 pp/);
  assert.equal(v.columns.at(-1), 'Mix limits');
  assert.ok(v.points.every(p => p.raw.reduce((a,b) => a+b) === p.total));
  assert.deepEqual(v.action[1], [4, 3, 1]);
  const miss = view(corpus, v.action[1]);
  assert.deepEqual(miss.rows.slice(0, 5).map(r => r.at(-1)), ['Inside', 'Inside', 'Inside', 'Inside', 'Outside']);
  assert.deepEqual(miss.rows[4].slice(0, 5), ['B05', 800, 368, 312, 120]);
  assert.match(miss.summary, /B05.*first.*Code.*39%.*36%/);
  assert.match(view(corpus, [5,4,0]).summary, /Web.*34%.*44%.*Code.*46%.*36%/);
  assert.equal(new Set(miss.zone.map(String)).size, 6);
  for (const p of miss.zone) {
    assert.equal(p.reduce((a,b) => a+b), 100);
    assert.deepEqual(p.map((x,i) => x-corpus.target[i]).sort((a,b) => a-b), [-6,0,6]);
  }
  assert.deepEqual(miss.controls[2].change(0), [4,3,0]);
  const changed = structuredClone(corpus);
  changed.records[2] = ['B03', 10000, 5601, 2499, 1900];
  assert.deepEqual(view(changed, changed.initial).action[1], [2,1,1]);
});

test('liquidity: compare month-end concentrations and balances without filling July', () => {
  const v = view(liquidity, liquidity.initial);
  assert.deepEqual(liquidity.parts, ['Reserves', 'T-bills', 'Bonds']);
  assert.equal(v.points[6], null);
  assert.equal(v.points.filter(Boolean).length, 11);
  assert.deepEqual(v.points[0].shares, [50, 35, 15]);
  assert.deepEqual(v.points[11].shares, [48, 32, 20]);
  assert.match(v.summary, /Dec.*[Bb]onds.*5 pp above Jan.*1000.*800.*USD/);
  assert.deepEqual(v.action[1], [7, 0]);
  const august = view(liquidity, v.action[1]);
  assert.match(august.summary, /Aug.*[Bb]onds.*40 pp above Jan.*1000.*700.*USD/);
  assert.deepEqual(august.action[1], liquidity.initial);
  assert.match(view(liquidity, [0, 7]).summary, /Jan.*40 pp below Aug.*700.*1000.*USD/);
  for (const s of [[6,0], [11,6], [6,6]]) {
    const gap = view(liquidity, s);
    assert.match(gap.summary, /July.*missing/);
    assert.deepEqual(gap.rows[6].slice(1,5), ['—', '—', '—', '—']);
  }
});

test('each tab accepts only complete integer states within the time and overlay bounds', () => {
  assert.deepEqual(cases.map(c => c.id), ['engineering', 'corpus', 'liquidity']);
  for (const c of cases) {
    assert.ok(c.title.length <= 15 && c.question.length === 2 && c.question.join(' ').length <= 46);
    for (const key of ['period', 'context', 'guide', 'why', 'method', 'origin']) assert.ok(c[key].trim());
    assert.match(c.origin, /synthetic/i);
    const s = c.initial;
    assert.equal(valid(c, s), true);
    assert.equal(valid(c, null), false);
    assert.equal(valid(c, new Array(s.length)), false);
    assert.equal(valid(c, s.slice(1)), false);
    assert.equal(valid(c, [...s, 0]), false);
    const max = c.records.length - 1;
    const limits = c === corpus ? [max, max, 1] : [max, max];
    assert.equal(valid(c, limits), true);
    assert.equal(valid(c, limits.map(() => 0)), true);
    limits.forEach((n,i) => {
      for (const x of [-1, n+1, 0.5, NaN, '0']) assert.equal(valid(c, s.with(i, x)), false);
    });
  }
});