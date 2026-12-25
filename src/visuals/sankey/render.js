import {cases} from './cases.js';

function valid(c, s) {
  return Array.isArray(s) && s.length === 3 &&
    [c.stages[0].length, c.stages[1].length, 2].every((max, i) =>
      Number.isInteger(s[i]) && s[i] >= 0 && s[i] <= max);
}

const colors = ['#deff66', '#70f3dc', '#ffaf71'];
const number = new Intl.NumberFormat('en-US').format;
const share = (n, base) => (100 * n / base).toFixed(1) + '%';

function view(c, s) {
  const [source, via, mode] = s;
  const nodes = c.stages.map(stage => stage.map(name => ({name, total: 0, traced: 0})));
  const [sources, middle, ends] = nodes;
  const routes = sources.flatMap((_, a) => middle.flatMap((_, b) =>
    ends.map((_, d) => ({path: [a,b,d], total: 0}))));
  for (const {path, quantity} of c.records) {
    const [a,b,d] = path;
    routes[(a * middle.length + b) * ends.length + d].total += quantity;
    path.forEach((j,i) => nodes[i][j].total += quantity);
  }
  const total = sources.reduce((sum, n) => sum + n.total, 0);
  const cohort = source ? sources[source-1].total : total;
  const base = mode === 1 ? total : cohort;
  const format = (n, denominator = base) => mode ? share(n, denominator) : number(n);
  const target = c.id === 'payments' ? 2 : 1;
  const comparison = sources.map(() => 0);
  for (const r of routes) {
    const [a,b,d] = r.path;
    const matchesStage = !via || via === b+1;
    if (matchesStage && d === target) comparison[a] += r.total;
    r.traced = matchesStage && (!source || source === a+1) ? r.total : 0;
    r.path.forEach((j,i) => nodes[i][j].traced += r.traced);
  }
  // Top labels always give the full starting cohorts. Below them the
  // numerator follows both filters; the middle filter never shrinks the base.
  sources.forEach(n => n.value = number(n.total));
  for (const n of [...middle, ...ends]) n.value = format(n.traced);
  const columns = [...c.headings, c.unit, `Traced ${c.unit.toLowerCase()}`];
  const rows = routes.map(({path, total, traced}) => [
    ...path.map((j,i) => nodes[i][j].name), total, traced
  ]);
  if (mode) {
    columns.push(`% of ${number(base)}`);
    rows.forEach(row => row.push(format(row[4])));
  }
  const controls = [
    [c.headings[0], ['All', ...c.stages[0]]],
    [c.headings[1], ['Both', ...c.stages[1]]],
    ['Labels', [c.unit, '% of all', '% of selected']]
  ].map(([label, options], i) => ({label, options, index: s[i],
    change: j => s.map((n,k) => i === k ? j : n)}));
  const stats = sources.map((n,i) => [n.name,
    format(comparison[i], mode === 2 ? n.total : total), colors[i], [i+1,via,mode]]);
  stats.push(['All', format(comparison.reduce((n,x) => n+x,0), total), '#eef6f8', [0,via,mode]]);
  const metric = ends[target].name;
  const heading = `${metric} · ${via ? middle[via-1].name : `All ${c.headings[1].toLowerCase()}s`}`;
  const note = mode === 2 ? 'Each row uses its own full intake.' : mode === 1 ?
    `Each row uses all ${number(total)} ${c.unit.toLowerCase()}.` : `Compare ${c.unit.toLowerCase()} by ${c.headings[0].toLowerCase()}.`;
  const hint = mode ? `Trace a ribbon · % of ${number(base)} ${c.unit.toLowerCase()}` : 'Select a source or ribbon to trace its route.';
  const place = source ? sources[source-1].name : '';
  const scope = [place,via && middle[via-1].name].filter(Boolean).join(' · ');
  const lead = comparison.indexOf(Math.max(...comparison));
  const leader = sources[lead].name;
  const contribution = number(comparison[lead]);
  const amount = n => number(n.traced);
  const result = amount(ends[target]) + (mode ? ` (${ends[target].value} of ${number(base)})` : '');
  let summary, action;
  if (c.id === 'invoices') {
    const rates = comparison.map((n,i) => n/sources[i].total);
    const highest = rates.indexOf(Math.max(...rates));
    const best = mode === 2 ? highest : lead;
    const contrast = mode === 2 ? 'the highest share' : 'the largest count';
    const detail = source === best+1 ? `, ${contrast} of any channel` :
      `; ${sources[best].name} leads with ${stats[best][1]}`;
    summary = `${scope || 'All channels'}: ${result} paid late${detail}.`;
    action = mode === 2 ? ['Trace the largest count', [lead+1,via,0]] : ['See the highest late share', [highest+1,via,2]];
  } else if (c.id === 'routing') {
    const detail = source ? `${amount(ends[2])} were blocked` : `${leader} contributed the most (${contribution})`;
    summary = `${scope || 'All tiers'}: ${result} went to human review; ${detail}.`;
    action = via === 1 ? ['Trace the large model', [source,2,mode]] : ['Trace the compact model', [source,1,mode]];
  } else {
    const detail = source ? `${amount(ends[1])} rejected` : `${leader} accounted for ${contribution} of them`;
    summary = `${scope || 'All checks'}: ${result} held; ${detail}.`;
    action = via === 2 ? ['Compare standard checks', [source,1,mode]] : ['Trace enhanced checks', [source,2,mode]];
  }
  return {nodes, routes, columns, rows, total, base, controls, stats, heading, hint, note, summary, action};
}

// Gates share one pixel scale. At the last gate pack by intermediate
// branch, then source, so the arriving ribbons need fewer crossings.
function layout(v, w) {
  const pad = w * .035, space = w * .16;
  const scale = (w - 2 * pad - space) / v.total;
  const bands = v.routes.filter(r => r.total).map(r => ({...r, width: scale * r.total, x: []}));
  const gates = v.nodes.map((stage,i) => {
    let left = pad;
    return stage.map((node,j) => {
      const group = bands.filter(r => r.path[i] === j);
      if (i === 2) group.sort((a,b) => a.path[1] - b.path[1]);
      let cursor = left;
      for (const r of group) {
        r.x.push(cursor);
        cursor += r.width;
      }
      const center = (left + cursor) / 2;
      left = cursor + space / (stage.length-1);
      return {...node, center};
    });
  });
  // Paint context first. Small active paths cross on top of large ones.
  bands.sort((a,b) => Boolean(a.traced) - Boolean(b.traced) || b.width - a.width);
  return {bands, gates};
}

function edge(x, y, offset, reverse = false) {
  const [a,b,c] = x.map(n => n + offset);
  const [top,upper,lower,bottom] = y;
  const u = (top+upper)/2, l = (lower+bottom)/2;
  if (reverse) return `L${c} ${bottom} C${c} ${l} ${b} ${l} ${b} ${lower} L${b} ${upper} C${b} ${u} ${a} ${u} ${a} ${top}`;
  return `M${a} ${top} C${a} ${u} ${b} ${u} ${b} ${upper} L${b} ${lower} C${b} ${l} ${c} ${l} ${c} ${bottom}`;
}

// Leave room for the labels to the right. Move text, never a small branch.
function labels(g, gates, s) {
  const {w,h,text,rect,line,circle,act} = g;
  const size = w < 370 ? 11 : w < 640 ? 12 : 14;
  const slot = Math.min(w/3, size * 8.2);
  const quiet = '#abc0cb', ink = '#eef6f8';
  gates.forEach((stage,i) => {
    const baseline = [15, h/2-4, h-24][i];
    let next = slot/2;
    stage.forEach(({name,value,center,traced},j) => {
      const x = Math.max(next, Math.min(center, w - slot * (stage.length-j-.5)));
      next = x + slot;
      const pinned = i < 2 && s[i] === j+1;
      const color = !traced ? quiet : i === 0 ? colors[j] : s[0] ? colors[s[0]-1] : ink;
      const visual = {'pointer-events':'none'};
      if (i !== 1) {
        const y = i === 0 ? 49 : h-49;
        line(center,y,x,i === 0 ? 40 : h-37,{stroke:color,'stroke-opacity':.65,...visual});
        circle(center,y,1.7,{fill:color,...visual});
      }
      if (pinned) circle(x-name.length*size*.31-7,baseline-size*.32,3,{fill:color,...visual});
      text(x,baseline,name,{'font-size':size,'font-weight':pinned ? 700 : 500,fill:traced ? ink : quiet,...visual});
      text(x,baseline+19,value,{'font-size':size+2,'font-weight':600,fill:color,...visual});
      if (i === 2) return;
      const state = [...s];
      state[i] = pinned ? 0 : j+1;
      const hit = rect(x-slot/2, i === 0 ? 0 : h/2-22, slot,44,{fill:'transparent'});
      act(hit, `${pinned ? 'Clear' : 'Trace'} ${name} · ${value}`, state);
    });
  });
}

function draw(c, s, v, g) {
  const {w,h,path,rect,act} = g;
  const {bands,gates} = layout(v,w);
  const y = [52, h/2-23, h/2+23, h-52];
  for (const r of bands) {
    const [a,b] = r.path, color = colors[a];
    const active = r.traced > 0;
    const band = path(edge(r.x,y,0) + edge(r.x,y,r.width,true) + 'Z', {
      'data-route':r.path.join(':'), fill:color, 'fill-opacity':active ? .24 : .055,
      stroke:color, 'stroke-opacity':active ? .85 : .2, 'stroke-width':.8
    });
    const route = r.path.map((j,i) => c.stages[i][j]).join(' → ');
    const selected = s[0] === a+1 && s[1] === b+1;
    act(band, `${route}: ${number(r.total)} ${c.unit.toLowerCase()} · ${selected ? 'Clear trace' : 'Trace '+c.stages[0][a]+' via '+c.stages[1][b]}`,
      selected ? [0,0,s[2]] : [a+1,b+1,s[2]]);

    // Interpolate inside the exact same boundaries. Small paths get no
    // artificial minimum width; group threads into a single path per band.
    const count = Math.floor(r.width / (active ? 3.5 : 5));
    let threads = '';
    for (let k=1; k<=count; k++) threads += edge(r.x,y,r.width*k/(count+1));
    if (threads) path(threads, {stroke:color,'stroke-opacity':active ? .56 : .14,
      'stroke-width':.72,'pointer-events':'none'});
  }
  // The paired middle rails align incoming and outgoing paths exactly.
  rect(0,y[1],w,y[2]-y[1],{fill:'#080e13','fill-opacity':.91,'pointer-events':'none'});
  for (const r of bands) {
    const color = colors[r.path[0]];
    for (const [i,j] of [[0,0],[1,1],[2,1],[3,2]]) {
      rect(r.x[j],y[i]-2,r.width,4,{fill:color,'fill-opacity':r.traced ? 1 : .25,'pointer-events':'none'});
    }
  }
  labels(g,gates,s);
}

export const sankey = {cases, valid, view, draw};
