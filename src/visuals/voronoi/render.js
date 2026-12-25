import {cases} from './cases.js';

const pct = n => `${n.toFixed(1)}%`;
const gap = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)} pp`;

function view(c, [id]) {
  const totals = c.metrics.map((_,i) => c.items.reduce((sum,row) => sum + row.values[i],0));
  const items = c.items.map(item => {
    const shares = item.values.map((n,i) => 100*n/totals[i]);
    return {...item, shares, delta:shares[1]-shares[0]};
  });
  const ranked = [...items].sort((a,b) => b.delta-a.delta || a.id-b.id);
  const contrast = ranked[0].id === id ? ranked.at(-1) : ranked[0];
  const action = [`Compare ${contrast.name}`, [contrast.id]];
  const stats = ranked.map(row => [row.name,gap(row.delta),row.id === id ? '#deff66' : '#abc0cb',[row.id]]);
  const columns = [c.group, ...c.metrics.flatMap((label,i) => [
    c.units[i] === 'GPU-hours' || c.units[i] === 'calls' ? label : `${label} (${c.units[i]})`, `${label} share`
  ]), 'Gap (pp)'];
  const rows = items.map(({name,values,shares,delta}) => [name,values[0],pct(shares[0]),values[1],pct(shares[1]),gap(delta)]);
  rows.push(['Total', totals[0], '100.0%', totals[1], '100.0%', '0.0 pp']);
  const selected = items.find(row => row.id === id);
  const controls = [{label:c.group, options:items.map(row => row.name),
    index:items.indexOf(selected), change:i => [items[i].id]}];
  const [a,b] = selected.shares.map(pct);
  const scope = c.id === 'gpu' ? `${a} of GPU-hours and ${b} of compute cost` :
    c.id === 'exposure' ? `${a} of exposure and ${b} of expected loss` :
    `${a} of calls and ${b} of outbound data`;
  const summary = `${selected.name} accounts for ${scope} (${gap(selected.delta)}).`;
  const hint = 'Select a cell or row to match both maps · pp = percentage points.';
  const note = `${c.heading}, in percentage points. Each column uses its own total. The selection does not change either total.`;
  if (!cache.has(c)) cache.set(c,c.metrics.map((_,j) => mosaic(items.map(row => row.shares[j]))));
  return {totals,items,selected,stats,action,columns,rows,controls,summary,hint,note,heading:c.heading,maps:cache.get(c)};
}

function valid(c, s) {
  return Array.isArray(s) && s.length === 1 && c.items.some(row => row.id === s[0]);
}

// A fixed constellation keeps the categories in comparable positions. Only
// power weights change. Solve once per immutable fixture in unit coordinates.
const cache = new WeakMap();
const sites = [[-.52,-.42],[.51,-.46],[.02,.04],[.68,.35],[-.05,.75],[-.74,.31]];
const disk = Array.from({length:256},(_,i) => {
  const theta = 2*Math.PI*i/256;
  return [Math.cos(theta),Math.sin(theta)];
});

function area(points) {
  let sum = 0;
  for (let i=0; i<points.length; i++) {
    const [x,y] = points[i], [u,v] = points[(i+1)%points.length];
    sum += x*v-y*u;
  }
  return sum/2;
}

// Keep the half-plane ax + by <= limit. Both neighbours use the same cut.
function clip(poly,a,b,limit) {
  const out = [];
  let prev = poly.at(-1);
  let d = a*prev[0]+b*prev[1]-limit;
  for (const p of poly) {
    const e = a*p[0]+b*p[1]-limit;
    if ((d > 0) !== (e > 0)) {
      const t = d/(d-e);
      out.push([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])]);
    }
    if (e <= 0) out.push(p);
    prev = p;
    d = e;
  }
  return out;
}

function mosaic(shares) {
  const total = area(disk);
  const targets = shares.map(n => n*total/100);
  const weights = shares.map(() => 0);
  for (let pass=0; pass<600; pass++) {
    // Expand |p-site_i|² − weight_i <= |p-site_j|² − weight_j.
    const power = sites.map(([x,y],i) => x*x+y*y-weights[i]);
    const cells = sites.map(([x,y],i) => {
      let poly = disk;
      for (const [j,[u,v]] of sites.entries()) {
        if (i !== j && poly.length) poly = clip(poly,2*(u-x),2*(v-y),power[j]-power[i]);
      }
      return poly;
    });
    const errors = cells.map((p,i) => targets[i]-area(p));
    if (errors.every(e => Math.abs(e) < total*0.00001)) return cells;
    // A positive deficit lowers that site's power distance, growing its cell.
    errors.forEach((e,i) => weights[i] += .22*e);
  }
  throw new Error('Power cell areas did not converge');
}

const number = new Intl.NumberFormat('en-US').format;
const ice = ['#74f1d8','#81caff','#9caaff','#6bdfe8','#afcee1','#73dfa8'];
const lime = '#deff66', ink = '#eef6f8', muted = '#abc0cb', navy = '#080e13';

function quantity(n,unit) {
  return unit === 'CHF' ? `CHF ${number(n)}` : `${number(n)} ${unit}`;
}

// Area centroid, unaffected by the many vertices along the circular rim.
function centre(poly) {
  let x = 0, y = 0;
  for (const [i,[a,b]] of poly.entries()) {
    const [u,v] = poly[(i+1)%poly.length];
    const cross = a*v-b*u;
    x += (a+u)*cross;
    y += (b+v)*cross;
  }
  const scale = 6*area(poly);
  return [x/scale,y/scale];
}

// Require the whole label box to be on the inside of every edge. If it
// won't fit, drop the second line, then the label, never widen the cell.
function fits(poly,x,y,rx,ry) {
  return poly.every(([a,b],i) => {
    const [u,v] = poly[(i+1)%poly.length], dx = u-a, dy = v-b;
    return dx*(y-b)-dy*(x-a) >= Math.abs(dx)*ry+Math.abs(dy)*rx;
  });
}

function outline(poly) {
  return 'M'+poly.map(([x,y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')+'Z';
}

function draw(c, s, v, g) {
  const {w,h,path,text,act} = g;
  const stacked = w < 390, compact = w < 600;
  const radius = stacked ? Math.min(h/4-8,(w-126)/2) : Math.min(w/4-10,(h-(compact ? 94 : 62))/2);
  const offset = Math.min(w/4,radius*1.18);
  const label = (x,y,value,size,color,weight=500) => text(x,y,value,{
    'font-size':size,'font-weight':weight,fill:color,'pointer-events':'none'
  });
  v.maps.forEach((map,j) => {
    const cx = stacked ? (w-118)/2 : w/2+(j ? offset : -offset);
    const cy = stacked ? h*(j ? .75 : .25) : h/2;
    const metric = c.metrics[j], unit = c.units[j];
    const total = quantity(v.totals[j],unit);
    const amount = quantity(v.selected.values[j],unit);
    const selection = `${v.selected.name} · ${pct(v.selected.shares[j])}`;
    if (stacked) {
      const x = (cx+radius+w)/2;
      label(x,cy-42,metric,12,ink,600);
      label(x,cy-24,total,11,muted);
      label(x,cy+1,v.selected.name,12,lime);
      label(x,cy+24,pct(v.selected.shares[j]),18,lime,700);
      label(x,cy+44,amount,11,ink);
    } else if (compact) {
      label(cx,cy-radius-25,metric,13,ink,600);
      label(cx,cy-radius-8,total,12,muted);
      label(cx,cy+radius+20,selection,14,lime,600);
      label(cx,cy+radius+38,amount,12,ink);
    } else {
      const base = unit === 'CHF' || unit === 'MB' ? total : number(v.totals[j]);
      label(cx,cy-radius-12,`${metric} · ${base}`,14,ink,600);
      label(cx,cy+radius+23,`${selection} · ${amount}`,13,lime,600);
    }
    map.forEach((poly,i) => {
      const item = v.items[i], on = item.id === s[0];
      const color = on ? lime : ice[i];
      const p = poly.map(([x,y]) => [cx+radius*x,cy+radius*y]);
      const mark = path(outline(p),{'data-cell':item.id,'data-map':j,'data-selected':on,
        fill:color,'fill-opacity':on ? .94 : .22,stroke:navy,'stroke-width':1.35,'stroke-linejoin':'round'});
      const percent = pct(item.shares[j]);
      act(mark,`${item.name} · ${metric}: ${quantity(item.values[j],unit)} (${percent}) · ${gap(item.delta)}`,[item.id]);

      // Nested contours are convex combinations of cell vertices and an
      // interior point, so the wireframe cannot bleed into a neighbour.
      const [x,y] = centre(p);
      const rings = Math.floor(Math.sqrt(area(p)/Math.PI)/4);
      let lines = '';
      for (let k=1; k<rings; k++) {
        const t = k/rings;
        lines += outline(p.map(([a,b]) => [x+(a-x)*t,y+(b-y)*t]));
      }
      if (lines) path(lines,{fill:'none',stroke:on ? navy : color,'stroke-opacity':on ? .11 : .29,
        'stroke-width':.7,'pointer-events':'none'});
      const size = radius > 140 ? 13 : 11;
      const half = item.name.length*size*.33+3;
      const wide = Math.max(half,percent.length*(size+2)*.33+3);
      if (fits(p,x,y,wide,size+8)) {
        label(x,y-5,item.name,size,on ? navy : ink,600);
        label(x,y+size+1,percent,size+2,on ? navy : color,700);
      } else if (fits(p,x,y,half,size*.65+2)) {
        label(x,y+size*.32,item.name,size,on ? navy : ink,600);
      }
    });
  });
}

export const voronoi = {cases,valid,view,draw};
