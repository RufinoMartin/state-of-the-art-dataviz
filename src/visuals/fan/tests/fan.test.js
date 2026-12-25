import test from 'node:test';
import assert from 'node:assert/strict';
import {fan} from '../render.js';

const [etl, machining, inference] = fan.cases;

test('matched replays: same differences, different absolute deadlines', () => {
  const a = fan.view(etl, etl.initial);
  const b = fan.view(etl, a.controls[0].change(1));
  for (const [scenario, v] of [a, b].entries()) {
    assert.equal(v.rows.length, 100);
    for (const [i, [, before, after, delta, breach]] of v.rows.entries()) {
      const j = i - 90;
      assert.equal(before, i < 90 ? 42 + i % 15 : (scenario ? 33 : 53) + j % 6);
      assert.equal(delta, i < 90 ? -(4 + i % 5) : 9 + j % 5);
      assert.equal(after, before + delta);
      assert.equal(breach, before <= 60 && after > 60 ? 'Yes' : 'No');
    }
    const stats = Object.fromEntries(v.stats);
    assert.equal(stats['New breaches'], `${scenario ? 0 : 10} / 100`);
    assert.equal(stats['Faster'], '90 / 100');
    assert.equal(stats['Mean change'], '−4.3 min');
    assert.equal(stats['Median change'], '−6 min');
  }
  assert.deepEqual(a.rows.map(r => r[3]), b.rows.map(r => r[3]));
  const focused = fan.view(etl, a.action[1]);
  assert.equal(focused.points.filter(p => p.focus).length, 10);
  assert.equal(focused.selected.pair, '53 → 62 min');
  const contrast = fan.view(etl, focused.action[1]);
  assert.equal(contrast.points.filter(p => p.focus).length, 0);
  assert.equal(contrast.selected.pair, '33 → 42 min');
});

test('machining: limits are inclusive and changing one end changes the leading line', () => {
  const v = fan.view(machining, machining.initial);
  const [low, high] = v.controls;
  assert.equal(low.format(low.value), '19.980 mm');
  assert.equal(high.format(high.value), '20.020 mm');
  assert.match(v.summary, /Line B.*9 of 54/);
  assert.match(fan.view(machining, v.action[1]).summary, /Line A.*23 of 48/);
  for (const state of [machining.initial, low.change(19988), high.change(20012), [19965, 20035, 0], [19995, 20005, 0]]) {
    const sample = fan.view(machining, state);
    assert.equal(sample.rows.length, 144);
    const stats = Object.fromEntries(sample.stats);
    for (const [line, n] of [['A', 48], ['B', 54], ['C', 42]]) {
      const rows = sample.rows.filter(r => r[1] === line);
      assert.equal(rows.length, n);
      let lows = 0, highs = 0;
      for (const [, , diameter, deviation, verdict] of rows) {
        const um = Math.round(Number(diameter) * 1000);
        assert.equal(Math.round(Number(deviation) * 1000), um - 20000);
        assert.equal(verdict, um < state[0] ? 'Low' : um > state[1] ? 'High' : 'Pass');
        if (verdict === 'Low') lows++;
        if (verdict === 'High') highs++;
      }
      assert.equal(stats[`Line ${line} · n=${n}`], `${lows} low · ${highs} high`);
    }
  }
  assert.match(fan.view(machining, [19965, 20035, 0]).summary, /All 144/);
});

test('inference: pair first-token timings and compare disjoint prompt lengths', () => {
  const all = fan.view(inference, inference.initial);
  assert.equal(inference.unit, 'ms');
  assert.match(inference.context, /first token/i);
  assert.match(inference.origin, /synthetic/i);
  assert.equal(all.rows.length, 80);
  assert.equal(new Set(all.rows.map(r => r[0])).size, 80);
  assert.match(all.summary, /54 of 80.*2 of 12/);
  assert.deepEqual(all.action[1], [3, 0]);
  assert.deepEqual(all.controls[0].options, ['All prompts', '1–511', '512–2047', '2048–8192']);
  const combined = [];
  for (const [band, min, max, faster, n] of [[1, 1, 511, 36, 40], [2, 512, 2047, 16, 28], [3, 2048, 8192, 2, 12]]) {
    const state = all.controls[0].change(band);
    assert.deepEqual(state, [band, 0]);
    const sample = fan.view(inference, state);
    assert.equal(sample.rows.length, n);
    assert.equal(sample.rows.filter(r => r[4] < 0).length, faster);
    assert.ok(sample.rows.some(r => r[4] === 0));
    assert.ok(sample.summary.includes(`${faster} of ${n}`));
    assert.equal(all.stats[band][1], `${faster} / ${n} · ${Math.round(100 * faster / n)}%`);
    for (const [, tokens, before, after, delta, verdict] of sample.rows) {
      assert.ok(tokens >= min && tokens <= max);
      assert.ok(before > 0 && after > 0);
      assert.equal(after - before, delta);
      assert.ok(delta >= inference.domain[0] && delta <= inference.domain[1]);
      assert.equal(verdict, delta < 0 ? 'Faster' : delta > 0 ? 'Slower' : 'Unchanged');
    }
    combined.push(...sample.rows);
  }
  assert.deepEqual(combined, all.rows);
  const long = fan.view(inference, all.action[1]);
  assert.deepEqual(long.rows[0], ['L001', 2048, 486, 506, 20, 'Slower']);
  assert.match(long.note, /2048 tokens/);
  assert.deepEqual(long.action[1], [1, 0]);
  assert.match(long.hint, /Slower.*[+]20 ms/);
});

test('URL state rejects malformed input and follows the current band size', () => {
  assert.deepEqual(fan.cases.map(c => c.id), ['etl', 'machining', 'inference']);
  for (const c of fan.cases) {
    assert.equal(c.question.length, 2);
    assert.ok(c.title.length <= 15 && c.question.join(' ').length <= 46);
    assert.equal(fan.valid(c, c.initial), true);
    for (const state of [null, undefined, {}, '0', [], new Array(c.initial.length), c.initial.slice(1), [...c.initial, 0]]) {
      assert.equal(fan.valid(c, state), false);
    }
    const v = fan.view(c, Object.freeze([...c.initial]));
    assert.equal(v.controls.length, c.initial.length);
    for (const [i, control] of v.controls.entries()) {
      const min = control.min ?? 0, max = control.max ?? control.options.length - 1;
      assert.equal(control.index ?? control.value, c.initial[i]);
      for (const bad of [min - 1, max + 1, NaN, Infinity, min + 0.1, String(min), null]) {
        assert.equal(fan.valid(c, c.initial.with(i, bad)), false);
      }
      for (let n = min; n <= max; n++) assert.equal(fan.valid(c, control.change(n)), true);
    }
    for (const state of [v.action[1], ...v.stats.map(r => r[3]).filter(Boolean)]) assert.equal(fan.valid(c, state), true);
  }
  assert.equal(fan.valid(inference, [3, 11]), true);
  assert.equal(fan.valid(inference, [3, 12]), false);
  assert.equal(fan.valid(inference, [0, 80]), false);
  assert.equal(fan.valid({id: 'other'}, [0, 0]), false);
});

test('keyboard selection exposes the chosen pair outside the SVG without filtering the table', () => {
  for (const c of fan.cases) {
    const a = fan.view(c, c.initial);
    const selected = fan.view(c, a.controls.at(-1).change(a.points.length - 1));
    assert.deepEqual(selected.rows, a.rows);
    assert.ok(selected.stats.some(([name, value]) => name.includes(selected.selected.id) && value === selected.selected.pair));
    assert.ok(selected.stats.length <= 5);
    assert.ok(selected.hint.includes(selected.selected.status));
  }
});

function plot(c, s, w, h) {
  const nodes = [], v = fan.view(c, s);
  const g = {w, h, act(node, label, state) { Object.assign(node, {label, state}); }};
  for (const tag of ['path', 'text', 'line', 'circle', 'rect']) {
    g[tag] = (...args) => {
      const attrs = typeof args.at(-1) === 'object' ? args.pop() : {};
      const node = {tag, args, attrs};
      nodes.push(node);
      return node;
    };
  }
  fan.draw(c, s, v, g);
  return {v, nodes};
}

test('SVG threads encode every exact signed delta and select the correct pair, even for ties', () => {
  for (const [c, s] of [[etl, [0, 0, 0]], [etl, [1, 1, 90]], [machining, machining.initial], [inference, [0, 2]], [inference, [3, 1]]]) {
    const {nodes, v} = plot(c, s, 720, 400);
    const threads = nodes.filter(n => n.tag === 'path' && n.state);
    assert.equal(threads.length, v.rows.length);
    assert.equal(new Set(threads.map(n => n.state.at(-1))).size, v.rows.length);
    assert.equal(threads.filter(n => n.attrs.stroke === '#deff66').length, 1);
    const slopes = [];
    for (const thread of threads) {
      assert.ok(fan.valid(c, thread.state));
      const point = v.points[thread.state.at(-1)];
      assert.ok(thread.label.includes(point.pair));
      const values = thread.args[0].match(/-?[\d.]+/g).map(Number);
      const dy = values[1] - values.at(-1);
      if (!point.delta) assert.equal(dy, 0);
      else slopes.push(dy / point.delta);
    }
    assert.ok(Math.min(...slopes) > 0 && Math.max(...slopes) - Math.min(...slopes) < 0.01);
    const labels = nodes.filter(n => n.tag === 'text').map(n => n.args[2]);
    if (c === inference) assert.ok(labels.includes('SLOWER') && labels.includes('FASTER'));
    assert.ok(labels.includes(v.selected.pair));
    assert.ok(labels.includes(`n = ${v.rows.length}`));
  }
});

test('side profile uses the entire sample, with stacked observations instead of smoothing for sparse samples', () => {
  const profile = ({nodes}) => nodes.find(n => n.tag === 'path' && n.attrs['data-profile'] === 'density')?.args[0];
  const a = profile(plot(etl, [0, 0, 0], 600, 350));
  assert.ok(a);
  assert.equal(profile(plot(etl, [1, 1, 91], 600, 350)), a);
  // A symmetric cluster of ninety jobs around −6 should peak at −6, not at the slower tail.
  const coords = [...a.matchAll(/([\d.]+),([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  const peak = coords.reduce((p, q) => p[0] >= q[0] ? p : q);
  const minusSix = plot(etl, [0, 0, 2], 600, 350).nodes.find(n => n.attrs['data-thread'] === 'R003');
  assert.ok(Math.abs(peak[1] - Number(minusSix.args[0].split(',').at(-1))) < 1.5);
  assert.ok(profile(plot(inference, [2, 1], 280, 350)));
  const sparse = plot(inference, [3, 1], 280, 350);
  assert.equal(profile(sparse), undefined);
  const dots = sparse.nodes.filter(n => n.tag === 'circle' && n.state);
  assert.equal(new Set(dots.map(n => n.args.slice(0, 2).join(','))).size, 12);
  assert.ok(dots.every(n => n.args[0] < 280 && fan.valid(inference, n.state)));
});

test('compact and wide axes label units, zero and changing limits without text collisions', () => {
  for (const [w, h] of [[280, 350], [439, 430], [440, 350], [1100, 430]]) {
    for (const [c, s] of [[etl, [0, 1, 90]], [machining, [19995, 20005, 51]], [machining, [19965, 20031, 0]], [inference, [1, 9]], [inference, [3, 11]]]) {
      const {nodes} = plot(c, s, w, h);
      const boxes = [];
      for (const {args: [x, y, label], attrs} of nodes.filter(n => n.tag === 'text')) {
        const size = Number(attrs['font-size'] || 12);
        const length = label.length * size * 0.63;
        const start = x - length * ({start: 0, end: 1}[attrs['text-anchor']] ?? 0.5);
        const end = start + length;
        assert.ok(start >= 0 && end <= w && y >= size && y + 4 < h, `${label} outside ${w} × ${h}`);
        for (const box of boxes) {
          assert.ok(start > box.end || end < box.start || Math.abs(y - box.y) >= Math.max(size, box.size) + 1,
            `${label} overlaps ${box.label} at ${w} × ${h}`);
        }
        boxes.push({start, end, size, y, label});
      }
      const labels = boxes.map(b => b.label);
      assert.ok(labels.includes('0') && labels.some(t => t.includes(c.unit)));
      if (c === machining) {
        assert.equal(nodes.filter(n => n.attrs['stroke-dasharray']).length, 2);
        assert.ok(labels.includes(`−${((20000 - s[0]) / 1000).toFixed(3)}`));
        assert.ok(labels.includes(`+${((s[1] - 20000) / 1000).toFixed(3)}`));
      }
    }
  }
});