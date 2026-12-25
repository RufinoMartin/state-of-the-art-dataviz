import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ternary} from '../render.js';

const [engineering, corpus, liquidity] = ternary.cases;

function render(c, s, w=800, h=380) {
  const nodes = [], selections = [];
  const g = {w, h, act: (node, label, state) => selections.push({node, label, state})};
  for (const kind of ['line','path','circle','text','rect']) {
    g[kind] = (...args) => {
      const attrs = typeof args.at(-1) === 'object' ? args.pop() : {};
      const node = {kind, args, attrs};
      nodes.push(node);
      return node;
    };
  }
  ternary.draw(c, s, ternary.view(c, s), g);
  return {nodes, selections};
}

const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-7, `${a} != ${b}`);

test('monospace labels fit between each other and the viewport across both layout modes', () => {
  for (const c of ternary.cases) for (let i=0; i<c.records.length; i++) {
    for (const w of [280, 320, 378, 440, 639, 640, 690, 800, 1100]) for (const h of [350,390,430]) {
      const s = c.initial.with(0,i).with(1, c.records.length-1-i);
      const {nodes} = render(c,s,w,h);
      const boxes = [];
      for (const {args:[x,y,str],attrs} of nodes.filter(n => n.kind === 'text')) {
        const size = Number(attrs['font-size'] || 12), width = str.length*size*0.62;
        const left = x - width*({start:0,middle:0.5,end:1}[attrs['text-anchor'] || 'middle']);
        const right = left+width, top = y-size*0.84, bottom = y+size*0.2;
        const info = `${c.id} ${i} ${w}×${h} ${str}`;
        assert.ok(left >= 0 && right <= w && top >= 0 && bottom <= h, info);
        for (const b of boxes) {
          assert.ok(right+2 <= b.left || b.right+2 <= left || top >= b.bottom+1 || b.top >= bottom+1, `${info} overlaps ${b.str}`);
        }
        boxes.push({left,right,top,bottom,str});
      }
    }
  }
});

test('full shares reach the three corners and equal thirds reach their centroid', () => {
  const records = [['A',3,3,0,0], ['B',3,0,3,0], ['C',3,0,0,3], ['D',3,1,1,1]];
  const {selections} = render({...engineering, records}, [3,0]);
  const [top,left,right,centre] = selections.sort((a,b) => a.state[0] - b.state[0]).map(e => e.node.args);
  near(top[0],400);
  assert.ok(left[0] < top[0] && top[0] < right[0] && top[1] < left[1]);
  near(left[1], right[1]);
  near(left[1]-top[1], (right[0]-left[0])*Math.sqrt(3)/2);
  for (const d of [0,1]) near(centre[d], (top[d]+left[d]+right[d])/3);
});

test('the fading trail skips July without a bridge or selectable phantom balance', () => {
  const {nodes, selections} = render(liquidity, liquidity.initial);
  assert.deepEqual(selections.map(e => e.state[0]).sort((a,b) => a-b), [0,1,2,3,4,5,7,8,9,10,11]);
  const joins = nodes.filter(n => n.attrs['data-trail']);
  assert.deepEqual(joins.map(n => n.attrs['data-trail']), ['Jan-Feb','Feb-Mar','Mar-Apr','Apr-May','May-Jun','Aug-Sep','Sep-Oct','Oct-Nov','Nov-Dec']);
  assert.ok(joins[0].attrs.opacity < joins.at(-1).attrs.opacity);
  const missing = render(liquidity, [6,0]);
  assert.equal(missing.nodes.filter(n => n.attrs['data-guide']).length, 0);
});

test('three share guides meet the active point; overlay reveals the six-sided boundary', () => {
  const {nodes, selections} = render(corpus, [4,3,1]);
  const hit = selections.find(e => e.state[0] === 4);
  const guides = nodes.filter(n => n.attrs['data-guide']);
  assert.deepEqual(guides.map(n => n.attrs['data-guide']), corpus.parts);
  for (const g of guides) assert.deepEqual(g.args.slice(0,2), hit.node.args.slice(0,2));
  const zone = nodes.find(n => n.attrs['data-limits']);
  assert.equal(zone.args[0].match(/[ML]/g).length, 6);
  assert.ok(!render(corpus, [4,3,0]).nodes.some(n => n.attrs['data-limits']));
  for (const {label, state} of selections) {
    assert.ok(label.includes(corpus.records[state[0]][0]));
    assert.deepEqual(state.slice(1), [3,1]);
  }
});