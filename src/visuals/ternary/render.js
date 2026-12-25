import { cases } from './cases.js';

// State: current observation, pinned observation, optional target limits.
function valid(c, s) {
  const inRange = i => Number.isInteger(i) && i >= 0 && i < c.records.length;
  return Array.isArray(s) && s.length === (c.target ? 3 : 2) && inRange(s[0]) && inRange(s[1]) &&
    (!c.target || s[2] === 0 || s[2] === 1);
}

const lime = '#deff66', ink = '#eef6f8', bg = '#080e13', muted = '#abc0cb';
const hues = ['#70f3dc', '#78c5ff', '#ffaf71'];

function measure([label, total, ...raw]) {
  if (raw.length !== 3 || !Number.isFinite(total) || total <= 0 ||
      !raw.every(x => Number.isFinite(x) && x >= 0) || raw[0]+raw[1]+raw[2] !== total) return null;
  return { label, total, raw, shares: raw.map(x => x * 100 / total) };
}

// At each corner of the feasible region one share is at its upper
// limit and one at its lower limit. The remaining share stays on target.
function targetZone(c) {
  return [[1,-1,0], [1,0,-1], [0,1,-1], [-1,1,0], [-1,0,1], [0,-1,1]]
    .map(d => c.target.map((x,i) => x + d[i] * c.tolerance));
}

function violations(c, p) {
  return p.shares.flatMap((x,i) => {
    const offset = x - c.target[i];
    if (Math.abs(offset) <= c.tolerance) return [];
    const limit = c.target[i] + Math.sign(offset) * c.tolerance;
    return [`${c.parts[i]} at ${x}% (${offset > 0 ? 'above' : 'below'} the ${limit}% limit)`];
  });
}

function finding(c, now, pin, first) {
  if (c.id === 'liquidity' && (!now || !pin)) return 'July’s balance report is missing. The gap is not a zero or an estimate.';
  if (!now || !pin) return 'No complete mix for one of these dates. Choose two recorded observations.';
  if (c.target) {
    const misses = violations(c, now);
    if (!misses.length) return `${now.label} is within all three source limits.`;
    return `${now.label}${now === first ? ' is the first miss' : ' is outside the limits'}: ${misses.join('; ')}.`;
  }
  if (now === pin) return `${now.label} is also pinned. Choose another ${c.time.toLowerCase()} to compare the mix.`;
  const delta = now.shares.map((x,i) => x - pin.shares[i]);
  if (c.id === 'liquidity') {
    const biggest = Math.max(...delta.map(Math.abs));
    const i = delta.findIndex(x => Math.abs(x) === biggest);
    return `${now.label}: ${c.parts[i]} share is ${biggest} pp ${delta[i] > 0 ? 'above' : 'below'} ${pin.label}. Total: ${pin.total} → ${now.total} ${c.unit}.`;
  }
  const i = (delta[2] >= 0 ? delta[0] <= delta[1] : delta[0] >= delta[1]) ? 0 : 1;
  const link = delta[i] * (now.raw[i] - pin.raw[i]) < 0 ? 'but' : 'and';
  return `Incidents: ${pin.raw[2]} → ${now.raw[2]} h. ${c.parts[i]}: ${pin.shares[i]}% → ${now.shares[i]}%, ${link} ${pin.raw[i]} → ${now.raw[i]} h.`;
}

function preset(c, s, first) {
  if (c.target) {
    if (first < 0) return [s[2] ? 'Hide limits' : 'Show limits', s.with(2, 1-s[2])];
    if (s[0] === first && s[2]) return ['Check last batch', [c.records.length-1, first, 1]];
    return ['Find first miss', [first, Math.max(0, first-1), 1]];
  }
  if (c.id === 'liquidity') return s[0] === 7 && s[1] === 0 ? ['Check December', [...c.initial]] : ['Check August', [7, 0]];
  return s[0] === 7 && s[1] === 0 ? ['Compare S09', [...c.initial]] : ['Compare S08', [7, 0]];
}

function view(c, s) {
  const [focus, reference] = s;
  const points = c.records.map(measure);
  const labels = c.records.map(r => r[0]);
  const now = points[focus], pin = points[reference];
  const controls = [
    {label: c.time, min: 0, max: labels.length-1, step: 1, value: focus, format: i => labels[i], change: i => s.with(0, i)},
    {label: 'Compare with', options: labels, index: reference, change: i => s.with(1, i)}
  ];
  const stats = c.parts.map((part,i) => [part, now ? `${now.shares[i]}% · ${now.raw[i]} ${c.unit}` : '—', hues[i]]);
  stats.push(['Total', now ? `${now.total} ${c.unit}` : '—', lime]);
  if (reference !== focus) stats.push([`Swap to ${labels[reference]}`, pin ? `${pin.total} ${c.unit}` : '—', ink, [reference, focus, ...s.slice(2)]]);
  const columns = [c.time, `Total (${c.unit})`, ...c.parts.map(p => `${p} (${c.unit})`), 'Selection'];
  const rows = c.records.map(([label,total,a,b,d],i) => [label,total ?? '—',a ?? '—',b ?? '—',d ?? '—',
    [i === focus && 'Current', i === reference && 'Pinned'].filter(Boolean).join(' + ') || '—']);
  let first = -1;
  if (c.target) {
    controls.push({label: 'Limits', options: ['Hide', 'Show'], index: s[2], change: i => s.with(2, i)});
    columns.push('Mix limits');
    first = points.findIndex(p => p && violations(c, p).length);
    points.forEach((p,i) => rows[i].push(!p ? '—' : violations(c, p).length ? 'Outside' : 'Inside'));
  }
  const note = c.target ? `Targets: ${c.parts.map((part,i) => `${c.target[i]}% ${part}`).join(', ')}. Each allows ±${c.tolerance} pp.` :
    c.id === 'liquidity' ? 'July is missing. Compare total balances as well as shares.' :
    'Hours count once. A smaller share can still mean more hours.';
  return {
    points, labels, controls, stats, columns, rows, note, zone: s[2] ? targetZone(c) : [],
    heading: `${labels[focus]} · ${now ? 'mix' : 'no data'}`, summary: finding(c, now, pin, points[first]), action: preset(c, s, first),
    hint: 'Select a dot to move the lime marker. The diamond stays pinned.'
  };
}

const polygon = vertices => `M${vertices.join('L')}Z`;
const diamond = (x,y,r) => polygon([[x,y-r],[x+r,y],[x,y+r],[x-r,y]]);
const between = (a,b,f) => [a[0]+f*(b[0]-a[0]), a[1]+f*(b[1]-a[1])];

function frame(w,h) {
  const wide = w >= 640;
  const ratio = Math.sqrt(3)/2;
  const side = Math.min(w - (wide ? 276 : 64), (h-86)/ratio);
  const high = side*ratio, top = (h-high-14)/2, base = top+high;
  const corners = [[w/2,top], [(w-side)/2,base], [(w+side)/2,base]];
  const project = ([a,b,d]) => [w/2 + side*(d-b)/200, base - high*a/100];
  return {wide, side, corners, project};
}

// Each family of grid lines is parallel to the edge opposite its 100% corner.
function lattice(g, frame, parts, selected, shares) {
  const {line, circle, path, text} = g;
  const {corners, side} = frame;
  const edge = polygon(corners);
  path(edge, {fill:'#0c1b22', 'fill-opacity':0.8, stroke:muted, 'stroke-opacity':0.62});
  const normal = [[-Math.sqrt(3)/2,-0.5],[0,1],[Math.sqrt(3)/2,-0.5]];
  const anchors = ['end','middle','start'];
  corners.forEach((corner,i) => {
    const start = corners[(i+1)%3], opposite = corners[(i+2)%3];
    const [nx,ny] = normal[i];
    for (let j=1; j<40; j++) {
      const [x,y] = between(start,corner,j/40);
      const major = j%4 === 0;
      if (j%2 === 0 || side >= 320) {
        line(x,y,...between(opposite,corner,j/40), {
          stroke:hues[i], 'stroke-width':major ? 0.9 : 0.55,
          opacity:major ? 0.3 : j%2 === 0 ? 0.15 : 0.075
        });
      }
      const tick = major ? 6 : 2.5;
      line(x,y,x+nx*tick,y+ny*tick,{stroke:hues[i], opacity:major ? 0.9 : 0.48, 'stroke-width':0.8});
      const far = !shares || Math.abs(j*2.5-shares[i])*side/100 > (i === 1 ? 28 : 20);
      if (j%8 === 0 && far) {
        text(x+nx*11,y+ny*11+4,String(j*2.5),{'text-anchor':anchors[i], 'font-size':10, fill:muted});
      }
    }
    circle(...corner,3,{fill:bg,stroke:hues[i],'stroke-width':1.6});
    text(corner[0]+[0,-22,22][i],corner[1]+(i ? 39 : -16),parts[i].toUpperCase(),{
      fill:hues[i], 'font-weight':600, 'font-size':side < 300 ? 12 : 13,
      'text-anchor':['middle','start','end'][i]
    });
  });
  if (!selected) return;
  shares.forEach((share,i) => {
    const [x,y] = between(corners[(i+1)%3],corners[i],share/100);
    const color = hues[i];
    line(...selected,x,y,{stroke:color,'stroke-width':5,opacity:0.12});
    line(...selected,x,y,{stroke:color,'stroke-width':1.5,'data-guide':parts[i]});
    circle(x,y,3,{fill:color,stroke:bg,'stroke-width':1});
    text(x+[-10,0,10][i],y+(i===1 ? 20 : 4),`${+share.toFixed(1)}%`,{
      'text-anchor':anchors[i], 'font-size':13, 'font-weight':700, fill:color
    });
  });
}

// Stamps use the same colour order as the axes. At desktop widths each gets
// a common 0–100 ruler for direct pin/current comparisons.
function stamp(g, frame, c, label, point, current) {
  const {line, text, circle, path, w, h} = g;
  const {wide, side} = frame;
  const width = wide ? Math.min(140,(w-side)/2-41) : 81;
  const inset = wide ? (w-side)/4-width/2-12 : 8;
  const x = current ? w-inset-width : inset;
  const y = wide ? h/2-86 : 16;
  const color = current ? lime : ink;
  if (current) circle(x+6,y-4,4.5,{fill:color});
  else path(diamond(x+6,y-4,5.5),{stroke:color,'stroke-width':1.6});
  const left = {'text-anchor':'start'};
  text(x+18,y,`${current ? 'NOW' : 'PIN'} ${label}`,{...left,fill:color,'font-size':12,'font-weight':600});
  if (!point) {
    text(x,y+20,'No data',{...left,fill:muted});
    return;
  }
  point.shares.forEach((share,i) => {
    const pct = `${+share.toFixed(1)}%`;
    if (!wide) {
      text(x+13+27*i,y+17,pct,{fill:hues[i],'font-size':11});
      return;
    }
    const row = y+34+i*47;
    text(x,row,c.parts[i],{...left,'font-size':10.5});
    text(x+width,row,pct,{'text-anchor':'end',fill:hues[i],'font-size':12});
    line(x,row+11,x+width,row+11,{stroke:'#354851'});
    for (let j=0; j<=10; j++) {
      const tx = x+j*width/10;
      line(tx,row+9,tx,row+13,{stroke:'#526570','stroke-width':0.8});
    }
    const end = x+width*share/100;
    line(x,row+11,end,row+11,{stroke:hues[i],'stroke-width':1.8});
    circle(end,row+11,3,{stroke:hues[i],fill:current ? hues[i] : bg});
  });
  if (wide) text(x,y+174,`${point.total} ${c.unit}`,{...left,fill:color});
}

function trail(g, v, s, positions) {
  const {line,circle,path,act} = g;
  const [focus,reference] = s;
  const fade = i => i > focus ? 0.29 : 0.32 + 0.68*(i+1)/(focus+1);
  positions.forEach((p,i) => {
    const previous = positions[i-1];
    if (!p || !previous) return;
    const color = i > focus ? muted : lime;
    line(...previous,...p,{stroke:color, 'stroke-width':7, opacity:fade(i)*0.12});
    line(...previous,...p,{stroke:color,'stroke-width':2.1,opacity:fade(i),
      'data-trail':`${v.labels[i-1]}-${v.labels[i]}`});
  });
  positions.forEach((p,i) => {
    if (!p) return;
    circle(...p,3.6,{fill:bg,stroke:i>focus ? muted : lime,'stroke-width':1.6,'stroke-opacity':Math.max(0.56,fade(i))});
  });
  const pin = positions[reference], now = positions[focus];
  if (pin) path(diamond(...pin,reference===focus ? 14 : 9),{stroke:ink,'stroke-width':2});
  if (now) {
    circle(...now,14,{fill:lime,'fill-opacity':0.11});
    circle(...now,9,{stroke:lime,'stroke-width':1,fill:'none'});
    circle(...now,5.6,{fill:lime,stroke:bg,'stroke-width':1.6});
  }
  // A nearby date must remain selectable even when the return path nearly
  // meets its starting point. Limit the hit radius, not the data coordinates.
  positions.forEach((p,i) => {
    if (!p) return;
    const distances = positions.map((q,j) => q && i!==j ? Math.hypot(q[0]-p[0],q[1]-p[1]) : Infinity);
    const r = Math.min(20, Math.min(...distances)*0.76);
    const hit = circle(...p,r,{fill:'transparent',stroke:'none'});
    const values = v.points[i].shares.map((x,j) => `${v.stats[j][0]} ${+x.toFixed(1)}%`);
    act(hit, `${v.labels[i]}: ${values.join(', ')}`, s.with(0,i));
  });
}

function draw(c, s, v, g) {
  const layout = frame(g.w,g.h);
  const positions = v.points.map(p => p && layout.project(p.shares));
  const [focus,reference] = s;
  lattice(g,layout,c.parts,positions[focus],v.points[focus]?.shares);
  if (v.zone.length) {
    const d = polygon(v.zone.map(layout.project));
    g.path(d,{stroke:'#c19afe','stroke-width':2,fill:'#c19afe','fill-opacity':0.19,'data-limits':'permitted'});
  }
  stamp(g,layout,c,v.labels[reference],v.points[reference],false);
  stamp(g,layout,c,v.labels[focus],v.points[focus],true);
  trail(g,v,s,positions);
}

export const ternary = { cases, valid, view, draw };