import test from 'node:test';
import assert from 'node:assert/strict';
import {sankey} from '../render.js';

const [invoices, routing, payments] = sankey.cases;

test('the first takeaway and its comparison name the leader, even when the fixture is rearranged', () => {
  for (const [c, first, second] of [[invoices,'Portal','Post'], [routing,'Extraction','Code'], [payments,'Business','Business']]) {
    const v = sankey.view(c,c.initial);
    assert.ok(v.summary.includes(first), v.summary);
    const compare = sankey.view(c,v.action[1]);
    assert.ok(compare.summary.includes(second), compare.summary);
  }
  const swapped = {...invoices, records: invoices.records.map(({id,path:[a,b,d],quantity}) => ({id,path:[2-a,b,d],quantity}))};
  const overview = sankey.view(swapped, [0,0,0]);
  assert.match(overview.summary, /Post/);
  assert.deepEqual(overview.action[1], [1,0,2]);
});

test('late volume and full-cohort late share identify different channels; open invoices stay in the base', () => {
  const portal = sankey.view(invoices, invoices.initial);
  assert.deepEqual(portal.stats.slice(0,3).map(r => r[1]), ['120','95','54']);
  const post = sankey.view(invoices, portal.action[1]);
  assert.equal(post.base, 150);
  assert.deepEqual(post.nodes[2].map(n => n.value), ['52.0%','36.0%','12.0%']);
  assert.match(post.summary, /Post.*36\.0%/);
  assert.equal(sankey.view(invoices, [3,2,1]).nodes[2][1].value, '4.5%');
  assert.equal(sankey.view(invoices, [3,2,2]).nodes[2][1].value, '36.0%');
});

test('the largest human review queue changes task when the LLM tier changes', () => {
  const compact = sankey.view(routing, routing.initial);
  assert.deepEqual(compact.nodes[2].map(n => n.traced), [1182,205,23]);
  assert.deepEqual(compact.stats.map(r => r[1]), ['45','35','125','205']);
  assert.match(compact.summary, /205.*human review.*Extraction.*125/);
  assert.deepEqual(compact.action[1], [0,2,0]);
  const large = sankey.view(routing, compact.action[1]);
  assert.deepEqual(large.nodes[2].map(n => n.traced), [534,134,22]);
  assert.match(large.summary, /134.*human review.*Code.*112/);
  const code = sankey.view(routing, [2,2,2]);
  assert.equal(code.base, 600);
  assert.equal(code.nodes[2][1].value, '18.7%');
  assert.equal(sankey.view(invoices, [3,1,0]).nodes[2][1].traced, 0);
});

test('bank payment holds exclude rejections and reveal the queue to clear first', () => {
  assert.equal(new Set(payments.records.map(r => r.id)).size, 2800);
  const all = sankey.view(payments, payments.initial);
  assert.deepEqual(all.stats.map(r => r[1]), ['42','96','15','153']);
  assert.deepEqual(all.action[1], [0,2,0]);
  const enhanced = sankey.view(payments, all.action[1]);
  assert.deepEqual(enhanced.nodes[2].map(n => n.traced), [385,88,127]);
  assert.match(enhanced.summary, /127.*held.*Business.*90/);
  const standard = sankey.view(payments, enhanced.action[1]);
  assert.match(standard.summary, /26.*held.*Mobile.*20/);
  const business = sankey.view(payments, [2,2,2]);
  assert.equal(business.base, 1000);
  assert.match(business.summary, /90 .*9\.0%.*held.*30 rejected/);
  assert.equal(sankey.view(payments, [3,1,0]).nodes[2][2].traced, 0);
});

test('complete paths count each invoice, request or payment exactly once', () => {
  for (const [c, expected] of [
    [invoices, [[700,350,150], [640,560], [833,269,98]]],
    [routing, [[1000,600,500], [1410,690], [1716,339,45]]],
    [payments, [[1500,1000,300], [2200,600], [2490,157,153]]]
  ]) {
    const v = sankey.view(c, [0,0,0]);
    assert.deepEqual(v.nodes.map(stage => stage.map(node => node.total)), expected);
    assert.equal(new Set(v.rows.map(r => r.slice(0,3).join('/'))).size, 18);
    c.stages.forEach((stage,i) => stage.forEach((name,j) => {
      const rows = v.rows.filter(r => r[i] === name);
      assert.equal(rows.reduce((n,r) => n + r[3], 0), expected[i][j]);
      assert.ok(rows.every(r => r[3] === r[4] && r.length === v.columns.length));
    }));
  }
});

function plot(c, s, w, h) {
  const v = sankey.view(c,s), bands = new Map(), texts = [], actions = [], contours = [];
  const mark = (...args) => args;
  sankey.draw(c,s,v,{
    w,h, line:mark, circle:mark, rect:mark,
    text: (x,y,t,attrs) => texts.push({x,y,t,attrs}),
    path(d,attrs) {
      assert.doesNotMatch(d, /NaN|Infinity|undefined/);
      if (attrs['data-route']) bands.set(attrs['data-route'],d);
      if (attrs.stroke && d.includes('C')) contours.push(d);
      return d;
    },
    act(node,label,state) { assert.ok(node && label && sankey.valid(c,state)); actions.push(state); }
  });
  return {v,bands,texts,actions,contours};
}

test('labels fit narrow plots; all visible routes and gates offer valid selections', () => {
  eachState((c,s) => {
    for (const [w,h] of [[280,350], [375,430], [650,350], [1100,430]]) {
      const {v,bands,texts,actions,contours} = plot(c,s,w,h);
      assert.deepEqual(texts.map(t => t.t).sort(), v.nodes.flat().flatMap(n => [n.name,n.value]).sort());
      const boxes = [];
      for (const {x,y,t,attrs} of texts) {
        const size = attrs['font-size'], half = t.length * size * .33;
        assert.ok(x-half >= 0 && x+half <= w && y-size >= 0 && y+size*.25 <= h, `${t} @ ${w}`);
        for (const b of boxes) assert.ok(Math.abs(b.y-y) >= Math.max(size,b.size) || Math.abs(b.x-x) >= half+b.half+4, `${t} @ ${w}`);
        boxes.push({x,y,size,half});
      }
      assert.ok(contours.length > 0);
      assert.equal(actions.length, bands.size + 5);
      assert.ok(actions.every(a => a[2] === s[2]));
    }
  });
});

test('each filled path keeps its true width at all three gates, regardless of trace or denominator', () => {
  for (const c of sankey.cases) for (const [w,h] of [[280,350],[680,390],[1100,430]]) {
    const {v,bands} = plot(c,[0,0,0],w,h);
    assert.deepEqual(plot(c,[2,1,2],w,h).bands, bands);
    assert.equal(bands.size,v.routes.filter(r => r.total).length);
    let scale;
    for (const {path,total} of v.routes) {
      const d = bands.get(path.join(':'));
      if (!total) { assert.equal(d,undefined); continue; }
      // One cubic per leg, a straight crossing of the middle gate, then reverse.
      const p = d.match(/-?[\d.]+/g).map(Number);
      assert.equal(p.length,32);
      assert.ok(p[1]<p[7] && p[7]<p[9] && p[9]<p[15]);
      scale ??= (p[16]-p[14])/total;
      assert.ok(scale > 0);
      for (const i of [0,6,8,14]) {
        assert.ok(p[i]>=0 && p[30-i]<=w);
        assert.ok(Math.abs(p[30-i]-p[i]-total*scale) < 1e-6);
      }
    }
  }
});

function eachState(check) {
  for (const c of sankey.cases) for (let a=0; a<=3; a++) for (let b=0; b<=2; b++) for (let m=0; m<=2; m++) {
    const s = Object.freeze([a,b,m]);
    check(c,s,sankey.view(c,s));
  }
}

test('every control, CTA and comparison opens a legal state and every table reconciles', () => {
  eachState((c,s,v) => {
    for (const value of [c.guide,c.why,c.origin,c.method,v.summary,v.hint,v.heading,v.action[0]]) {
      assert.ok(typeof value === 'string' && value.length > 0, c.id);
    }
    assert.deepEqual(v.controls.map(control => control.index), s);
    v.controls.forEach((control,i) => control.options.forEach((_,j) => {
      assert.deepEqual(control.change(j), s.with(i,j));
      assert.ok(sankey.valid(c, control.change(j)));
    }));
    assert.notDeepEqual(v.action[1], s);
    assert.ok(sankey.valid(c, v.action[1]));
    for (const [label,value,,jump] of v.stats) assert.ok(label && typeof value === 'string' && sankey.valid(c,jump));
    let traced = 0;
    for (const row of v.rows) {
      const active = [0,1].every(i => !s[i] || c.stages[i][s[i]-1] === row[i]);
      assert.equal(row[4], active ? row[3] : 0);
      assert.equal(row.length,v.columns.length);
      if (s[2]) assert.equal(row[5], (100*row[4]/v.base).toFixed(1)+'%');
      traced += row[4];
    }
    for (const stage of v.nodes) assert.equal(stage.reduce((n,r) => n+r.traced,0), traced);
  });
});

test('only complete, bounded source / intermediate stage / label states are linkable', () => {
  assert.deepEqual(sankey.cases.map(c => c.id), ['invoices', 'routing', 'payments']);
  for (const c of sankey.cases) {
    assert.ok(c.title.length <= 15 && c.question.length === 2 && c.question.join(' ').length <= 46);
    assert.ok(sankey.valid(c, c.initial));
    for (const s of [[0,0,0], [3,2,2]]) assert.equal(sankey.valid(c, s), true);
    for (const s of [null, {}, '000', [], [0,0], [1,2,1,0], Array(3), ...[0,1,2].flatMap(i =>
      [-1, i === 0 ? 4 : 3, 1.5, '1', NaN, Infinity].map(n => [0,0,0].with(i,n)))]) {
      assert.equal(sankey.valid(c, s), false);
    }
  }
});