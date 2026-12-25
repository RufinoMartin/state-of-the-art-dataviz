import test from 'node:test';
import assert from 'node:assert/strict';
import {voronoi} from '../render.js';

const answers = [
  ['gpu', 100000, 200000, 'Training', '+16.0 pp', 'Serving', '−10.0 pp'],
  ['exposure', 500000000, 5000000, 'Retail', '+21.0 pp', 'Property', '−18.0 pp'],
  ['traffic', 10000000, 1000000, '/export', '+37.0 pp', '/search', '−22.0 pp']
];

test('all six totals, exact evidence and opposite extremes of the signed ranking', () => {
  assert.deepEqual(voronoi.cases.map(c => c.id), answers.map(a => a[0]));
  for (const [i,c] of voronoi.cases.entries()) {
    const [,a,b,first,high,last,low] = answers[i];
    const v = voronoi.view(c,c.initial);
    assert.deepEqual(v.totals,[a,b]);
    assert.deepEqual(v.stats[0].slice(0,2),[first,high]);
    assert.deepEqual(v.stats.at(-1).slice(0,2),[last,low]);
    assert.deepEqual(v.stats.at(-1)[3],v.action[1]);
    assert.equal(new Set(c.items.map(row => row.id)).size,6);
    assert.equal(v.stats.length,6);
    let prev = Infinity;
    for (const [name,gap,,state] of v.stats) {
      const item = c.items.find(row => row.id === state[0]);
      assert.equal(item.name,name);
      const [x,y] = item.values;
      const delta = y*100/b - x*100/a;
      assert.ok(delta <= prev);
      prev = delta;
      assert.equal(Number(gap.replace('−','-').split(' ')[0]),delta);
      assert.deepEqual(v.rows.find(row => row[0] === name),[name,x,`${(x*100/a).toFixed(1)}%`,y,`${(y*100/b).toFixed(1)}%`,gap]);
    }
  }
});

test('selection uses source IDs, never rank, across the menu, action and evidence', () => {
  for (const c of voronoi.cases) {
    for (const bad of [null,[],[0],[-1],[7],[1,2],['1'],[1.5]]) assert.equal(voronoi.valid(c,bad),false);
    for (const row of c.items) {
      const s = [row.id];
      assert.ok(voronoi.valid(c,s));
      const v = voronoi.view(c,s), menu = v.controls[0];
      assert.ok(v.heading && v.hint && v.note && v.summary.includes(row.name));
      assert.ok(v.summary.includes(v.stats.find(r => r[0] === row.name)[1]));
      assert.equal(menu.options[menu.index],row.name);
      for (const [i,item] of c.items.entries()) assert.deepEqual(menu.change(i),[item.id]);
      assert.notDeepEqual(v.action[1],s);
      assert.ok(voronoi.valid(c,v.action[1]));
      assert.ok(v.rows.every(r => r.length === v.columns.length));
    }
  }
});

test('independent fixture checks: CHF cents/hour, loss basis points and response bytes/call', () => {
  const rates = [[300,150,200,125,150,50],[50,250,100,150,60,10],[45000,7500000,90000,400000,38000,1000]];
  for (const [i,c] of voronoi.cases.entries()) {
    for (const {id,values:[x,y]} of c.items) {
      assert.equal(y*[100,10000,1000000][i], x*rates[i][id-1],`${c.id}/${id}`);
    }
  }
});

// Measure the polygons independently as a fan of triangles about vertex 0.
function area(points) {
  const [x,y] = points[0];
  return points.slice(1).reduce((sum,[u,v],i) => {
    const [a,b] = points[i];
    return sum + ((a-x)*(v-y)-(b-y)*(u-x))/2;
  },0);
}

test('clipped cells cover each disk to 0.05 pp, including the 0.2% cell; stable and cached', () => {
  let worst = 0;
  for (const c of voronoi.cases) {
    const v = voronoi.view(c,c.initial);
    assert.equal(v.maps.length,2);
    assert.equal(v.maps,voronoi.view(c,v.action[1]).maps);
    assert.deepEqual(v.maps,voronoi.view(structuredClone(c),c.initial).maps);
    for (const [j,map] of v.maps.entries()) {
      const sum = map.reduce((s,p) => s+area(p),0);
      assert.ok(Math.abs(sum/Math.PI-1) < .0005);
      for (const [i,p] of map.entries()) {
        assert.ok(area(p)>0 && p.every(([x,y]) => x*x+y*y <= 1+1e-10));
        const target = 100*c.items[i].values[j]/v.totals[j];
        worst = Math.max(worst,Math.abs(100*area(p)/sum-target));
      }
    }
  }
  assert.ok(worst < .05,`max area error ${worst} pp`);
});

// Exercise the collection drawing protocol without a browser. Use conservative
// mono boxes; also re-measure the actual SVG coordinates, not just the solver.
function plot(c,s,w,h) {
  const marks = [], texts = [];
  const g = {w,h, path:(d,a) => ({d,...a}), circle:()=>{}, line:()=>{},
    act:(p,label,state) => marks.push({...p,label,state}),
    text:(x,y,value,a) => {
      const font = a['font-size'], half = String(value).length*font*.32;
      texts.push({value,x0:x-half,x1:x+half,y0:y-font*.9,y1:y+font*.24});
    }};
  const v = voronoi.view(c,s);
  voronoi.draw(c,s,v,g);
  return {marks,texts,v};
}

test('both SVG maps preserve shares, IDs and selection; labels fit from 280 to 1100px', t => {
  let worst = 0;
  for (const c of voronoi.cases) {
    for (const [w,h] of [[280,350],[320,355],[360,355],[389,355],[390,355],[420,355],[510,355],[600,350],[690,350],[800,400],[1100,430]]) {
      const {marks,texts,v} = plot(c,c.initial,w,h);
      assert.equal(marks.length,c.items.length*2);
      for (const [j,metric] of c.metrics.entries()) {
        const cells = marks.filter(p => p['data-map'] === j);
        assert.equal(cells.length,c.items.length);
        assert.ok(texts.some(text => text.value.includes(metric)));
        const areas = cells.map(p => {
          const points = [...p.d.matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [+m[1],+m[2]]);
          assert.ok(points.length >= 3 && points.every(([x,y]) => x>=0 && x<=w && y>=0 && y<=h));
          return area(points);
        });
        const sum = areas.reduce((a,b) => a+b);
        cells.forEach((p,i) => {
          const item = v.items.find(row => row.id === p['data-cell']);
          assert.deepEqual(p.state,[item.id]);
          assert.equal(p['data-selected'],item.id === c.initial[0]);
          assert.ok(p.label.includes(item.name) && p.label.includes(metric));
          worst = Math.max(worst,Math.abs(100*areas[i]/sum-item.shares[j]));
        });
      }
      for (const [i,a] of texts.entries()) {
        assert.ok(a.x0>=0 && a.y0>=0 && a.x1<=w && a.y1<=h, `${c.id} ${w}: edge ${a.value}`);
        for (const b of texts.slice(i+1)) {
          assert.ok(a.x1<=b.x0 || a.x0>=b.x1 || a.y1<=b.y0 || a.y0>=b.y1,`${c.id} ${w}: ${a.value} / ${b.value}`);
        }
      }
    }
    for (const item of c.items) {
      const {marks} = plot(c,[item.id],280,355);
      assert.deepEqual(marks.filter(p => p['data-selected']).map(p => p.state),[[item.id],[item.id]]);
    }
  }
  t.diagnostic(`Maximum rendered error: ${worst.toFixed(6)} pp`);
  assert.ok(worst < .05);
});
