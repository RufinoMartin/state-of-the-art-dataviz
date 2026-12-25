const lime = '#deff66', aqua = '#70f3dc', peach = '#ffaf71', blue = '#78c5ff';
const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value);
const id = (prefix, i) => prefix + String(i + 1).padStart(3, '0');
const ratio = (n, total) => `${n} / ${total}`;
const count = (points, predicate) => points.filter(predicate).length;

const etl = {
  id: 'etl', title: 'ETL release', initial: [0, 0, 0],
  question: ['Would you ship', 'a faster pipeline?'],
  context: 'Matched jobs · 60-minute deadline', period: 'One replay per build',
  guide: 'Each thread ends at new time minus old time. Below zero is faster. Highlight breaches to see jobs that crossed 60 minutes, then switch sets without changing the selected job.',
  why: 'The fan separates the slow tail from the faster majority. Identical changes can hide different deadline risks. For a ship decision based only on misses, use the paired times and a count.',
  method: 'A new breach means before ≤ 60 and after > 60 minutes. Sets A and B use identical changes. The ten jobs that slow down have 20 more minutes of headroom in B. Means use all pairs; the median averages the two middle changes.',
  origin: 'Synthetic replay fixtures v1. Jobs 1–90 start at 42–56 min and save 4–8 min in repeating cycles. Jobs 91–100 start at 53–58 min in A or 33–38 in B and add 9–13 min. No missing pairs or production benchmarks.',
  unit: 'min', reference: 'Before', domain: [-12, 16], tick: 4, bandwidth: 2.5,
  inspect: 'Job',
};

function replays([set, highlight, index]) {
  const points = Array.from({length: 100}, (_, i) => {
    const j = i - 90;
    const before = i < 90 ? 42 + i % 15 : (set ? 33 : 53) + j % 6;
    const delta = i < 90 ? -(4 + i % 5) : 9 + j % 5;
    const after = before + delta;
    const breach = before <= 60 && after > 60;
    return {id: id('R', i), before, after, delta, breach, focus: !highlight || breach,
      pair: `${before} → ${after} min`, status: breach ? 'New breach' : 'On time'};
  });
  const n = points.length, breaches = count(points, p => p.breach);
  const changes = points.map(p => p.delta).sort((a, b) => a - b);
  const mean = changes.reduce((sum, d) => sum + d, 0) / n;
  const median = (changes[n / 2 - 1] + changes[n / 2]) / 2;
  const faster = count(points, p => p.delta < 0);
  const tail = points.findIndex(p => p.delta > 0);
  const focus = [set, 1, index < tail ? tail : index];
  return {
    points,
    controls: [
      {label: 'Replay set', options: ['A · Tight', 'B · Roomy'], index: set, change: i => [i, highlight, index]},
      {label: 'Highlight', options: ['All jobs', 'New breaches'], index: highlight, change: i => i ? focus : [set, 0, index]},
    ],
    summary: `${faster} of ${n} jobs run faster. ${breaches ? `Set A still creates ${breaches} new breaches of the 60-minute deadline.` : 'With more headroom, set B creates no new breaches.'}`,
    action: highlight ? [`Compare set ${set ? 'A' : 'B'}`, [1 - set, 1, index]] : ['Highlight new breaches', focus],
    heading: 'Matched jobs',
    stats: [['New breaches', ratio(breaches, n), peach, focus], ['Faster', ratio(faster, n), aqua, [set, 0, 0]],
      ['Mean change', `${signed(mean)} min`], ['Median change', `${signed(median)} min`]],
    note: highlight && !breaches ? 'No new breaches. Dim threads show all jobs; the selected pair stays visible.' : 'Only the original durations differ between sets A and B.',
    columns: ['Job', 'Before (min)', 'After (min)', 'Change (min)', 'New breach?'],
    rows: points.map(p => [p.id, p.before, p.after, p.delta, p.breach ? 'Yes' : 'No']),
  };
}

// Work in whole micrometres. Convert only for display so boundary tests are exact.
const mm = um => (um / 1000).toFixed(3);
const machining = {
  id: 'machining', title: 'Machining', initial: [19980, 20020, 51],
  question: ['Which line has', 'the most rejects?'],
  context: 'Shaft diameters · 20.000 mm target', period: 'One shift',
  guide: 'Each endpoint is a diameter minus the target. The two dashed lines are the limits. Peach shafts fall outside; aqua shafts pass. Choose a line in the readout to inspect one of its shafts.',
  why: 'The two tails show which limit catches each shaft. For a simple reject count by line, a table is clearer. The biggest count need not mean the worst rate when batches differ in size.',
  method: 'Compare unrounded integer micrometres, displayed as mm. Values exactly on either limit pass. Rank lines by total rejects (low plus high); report ties and include every measured shaft in its own line’s denominator.',
  origin: 'Synthetic shift v1. Lines A, B and C have offsets of −11, +12 and +1 µm. Each adds two repeating integer deviations, from −11 to 11 and −9 to 9 µm. No missing readings or measurement error; not a process capability study.',
  unit: 'mm', reference: 'Target', domain: [-40, 40], tick: 10, bandwidth: 6,
  inspect: 'Shaft',
};
const lines = [['A', 48, -11], ['B', 54, 12], ['C', 42, 1]];
function shafts([low, high, index]) {
  const points = lines.flatMap(([line, n, bias]) => Array.from({length: n}, (_, i) => {
    const delta = bias + (7 * i % 23 - 11) + (11 * i % 19 - 9);
    const diameter = 20000 + delta;
    const status = diameter < low ? 'Low' : diameter > high ? 'High' : 'Pass';
    return {line, id: id(line, i), delta, diameter, status, focus: true,
      pair: `20.000 → ${mm(diameter)} mm`, color: status === 'Pass' ? aqua : peach};
  }));
  const groups = lines.map(([line]) => {
    const batch = points.filter(p => p.line === line);
    const lows = count(batch, p => p.status === 'Low');
    const highs = count(batch, p => p.status === 'High');
    const pick = batch.find(p => p.status !== 'Pass') || batch[0];
    return {line, lows, highs, total: lows + highs, n: batch.length, pick: points.indexOf(pick)};
  });
  const rejects = count(points, p => p.status !== 'Pass');
  const max = Math.max(...groups.map(g => g.total));
  const leaders = groups.filter(g => g.total === max);
  const first = leaders[0];
  const summary = !max ? `All ${points.length} shafts pass at these limits.`
    : leaders.length > 1 ? `Lines ${leaders.map(g => g.line).join(' and ')} tie at ${max} rejects each.`
    : `Line ${first.line} has the most rejects: ${max} of ${first.n} shafts (${first.lows} low, ${first.highs} high).`;
  const format = v => `${mm(v)} mm`;
  return {
    points, limits: [low - 20000, high - 20000], summary,
    controls: [
      {label: 'Lower limit', min: 19965, max: 19995, step: 1, value: low, format, change: v => [v, high, index]},
      {label: 'Upper limit', min: 20005, max: 20035, step: 1, value: high, format, change: v => [low, v, index]},
    ],
    action: low === 19988 && high === 20020 ? ['Restore ±0.020 mm', machining.initial.slice()] : ['Try 19.988–20.020 mm', [19988, 20020, 0]],
    heading: 'Rejects by line',
    stats: [...groups.map(g => [`Line ${g.line} · n=${g.n}`, `${g.lows} low · ${g.highs} high`,
      points[index].line === g.line ? lime : blue, [low, high, g.pick]]), ['All rejects', ratio(rejects, points.length), peach]],
    note: 'Both limits are inclusive. Counts, not rates, determine the leader.',
    columns: ['Shaft', 'Line', 'Diameter (mm)', 'Deviation (mm)', `Verdict (${mm(low)}–${mm(high)} mm)`],
    rows: points.map(p => [p.id, p.line, mm(p.diameter), mm(p.delta), p.status]),
  };
}

const inference = {
  id: 'inference', title: 'LLM inference', initial: [0, 0],
  question: ['Did long prompts get', 'a faster first token?'],
  context: 'LLM inference · time to first token', period: 'Paired build replays',
  guide: 'Below zero, the new build returned the first token sooner. Choose a prompt length in tokens, then inspect a replay to compare both times.',
  why: 'Short prompts dominate the overall result. Splitting the fan by length reveals slowdowns on longer inputs and shows how few long prompts were tested.',
  method: 'Subtract the old build’s time to first token from the new build’s for each prompt. Only negative changes count as faster. Rates use all pairs in the band, including ties, and round to whole percentages.',
  origin: 'Synthetic replays of the same 80 prompts on two serving builds, once per build at fixed concurrency. These pairs illustrate a release trade-off, not a production benchmark.',
  unit: 'ms', reference: 'Before', domain: [-120, 160], tick: 40, bandwidth: 18,
  inspect: 'Replay',
};

// Input tokens, before and after time to first token (ms), grouped by length.
const samples = [
  [
    [32, 127, 93], [48, 139, 98], [64, 130, 108], [68, 126, 88],
    [77, 112, 124], [80, 142, 99], [97, 155, 101], [104, 136, 112],
    [126, 158, 111], [128, 148, 111], [133, 166, 107], [144, 160, 127],
    [152, 177, 115], [164, 142, 142], [176, 164, 116], [181, 169, 134],
    [191, 183, 128], [200, 158, 131], [211, 174, 140], [223, 185, 133],
    [230, 171, 126], [236, 158, 187], [249, 193, 142], [256, 168, 142],
    [270, 190, 149], [284, 201, 140], [295, 187, 170], [306, 185, 143],
    [324, 205, 161], [339, 197, 159], [356, 222, 151], [368, 207, 151],
    [384, 198, 163], [403, 218, 179], [427, 235, 162], [446, 221, 201],
    [464, 233, 190], [480, 204, 222], [496, 218, 189], [511, 240, 194]
  ],
  [
    [512, 236, 212], [540, 258, 216], [576, 226, 242], [608, 244, 210],
    [656, 269, 223], [700, 271, 259], [754, 268, 290], [800, 286, 257],
    [860, 298, 239], [912, 281, 289], [960, 301, 290], [1024, 323, 287],
    [1096, 315, 342], [1144, 339, 311], [1208, 326, 326], [1280, 364, 350],
    [1356, 378, 390], [1400, 354, 327], [1480, 385, 409], [1536, 399, 360],
    [1616, 380, 425], [1680, 423, 370], [1744, 418, 450], [1792, 425, 409],
    [1864, 432, 481], [1920, 447, 483], [2000, 486, 472], [2047, 462, 520]
  ],
  [
    [2048, 486, 506], [2304, 540, 620], [2528, 602, 542], [2944, 684, 719],
    [3328, 742, 742], [3584, 785, 835], [4096, 882, 862], [4608, 992, 1072],
    [5120, 1102, 1167], [6144, 1286, 1386], [7168, 1482, 1622], [8192, 1700, 1820]
  ]
].map((rows, band) => rows.map(([tokens, before, after], i) => {
  const delta = after - before;
  return {id: id('SML'[band], i), tokens, before, after, delta, focus: true,
    pair: `${before} → ${after} ms`, status: delta < 0 ? 'Faster' : delta > 0 ? 'Slower' : 'Unchanged'};
}));
const groups = [samples.flat(), ...samples];
const labels = ['All prompts', '1–511', '512–2047', '2048–8192'];
function latency([band, index]) {
  const points = groups[band];
  const faster = groups.map(group => count(group, p => p.delta < 0));
  const share = i => `${faster[i]} of ${groups[i].length}`;
  const change = i => [i, 0];
  return {
    points,
    controls: [{label: 'Prompt tokens', options: labels, index: band, change}],
    summary: band ? `At ${labels[band]} tokens, ${share(band)} prompts got a faster first token. ${count(points, p => p.delta > 0)} got slower.`
      : `The first token arrived sooner for ${share(0)} prompts overall, but only ${share(3)} long prompts.`,
    action: band === 3 ? ['Compare short prompts', change(1)] : ['Inspect long prompts', change(3)],
    heading: 'Faster first token',
    stats: groups.map((group, i) => [labels[i], `${ratio(faster[i], group.length)} · ${Math.round(100 * faster[i] / group.length)}%`, i === band ? lime : aqua, change(i)]),
    note: `${points[index].id} · ${points[index].tokens} tokens. Times measure the first token, not the full response.`,
    columns: ['Replay', 'Prompt tokens', 'Before (ms)', 'After (ms)', 'Change (ms)', 'First token'],
    rows: points.map(p => [p.id, p.tokens, p.before, p.after, p.delta, p.status]),
  };
}

const calculate = {etl: replays, machining: shafts, inference: latency};
function view(c, s) {
  const v = calculate[c.id](s);
  const index = s.at(-1);
  const change = i => [...s.slice(0, -1), i];
  const selected = v.points[index];
  v.controls.push({label: c.inspect, options: v.points.map(p => p.id), index, change});
  v.stats.push([selected.id, selected.pair, lime]);
  const hint = `${selected.status} · ${difference(c, selected.delta)} ${c.unit}. Select a thread or choose a ${c.inspect.toLowerCase()}.`;
  return {...v, selected, hint};
}

/** Validate direct links before constructing a view, including the band-local replay index. */
function valid(c, s) {
  if (!Array.isArray(s) || s.length !== (c?.id === 'inference' ? 2 : 3)) return false;
  const within = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const [a, b, i] = s;
  switch (c?.id) {
    case 'etl': return within(a, 0, 1) && within(b, 0, 1) && within(i, 0, 99);
    case 'machining': return within(a, 19965, 19995) && within(b, 20005, 20035)
      && within(i, 0, lines.reduce((sum, line) => sum + line[1], 0) - 1);
    case 'inference': return within(a, 0, groups.length - 1) && within(b, 0, groups[a].length - 1);
    default: return false;
  }
}

const ink = '#eef6f8', muted = '#abc0cb', bg = '#080e13';
const left = {'text-anchor': 'start'}, right = {'text-anchor': 'end'};
const passive = {'pointer-events': 'none'};
const colorOf = p => p.color || (p.delta < 0 ? aqua : p.delta > 0 ? peach : blue);
const difference = (c, delta) => c.id === 'machining' && delta
  ? (delta > 0 ? '+' : '−') + mm(Math.abs(delta)) : signed(delta);

function frame(c, w, h) {
  const [min, max] = c.domain;
  const top = 39, bottom = h - (w < 440 ? 73 : 59);
  const y = d => top + (max - d) / (max - min) * (bottom - top);
  const start = {machining: 61, inference: 50, etl: 42}[c.id];
  const end = Math.round(w * 0.69);
  return {top, bottom, start, end, y, zero: y(0)};
}

function axes(c, v, {w, text, line, rect}, {top, bottom, start, end, y}) {
  const [min, max] = c.domain;
  const size = w < 440 ? 11 : 12;
  const limits = v.limits || [];
  text(8, 16, `Δ ${c.unit} · ${c.reference}`, {...left, 'font-size': size});
  text(w * 0.52, 16, `n = ${v.points.length}`, {fill: ink});
  if (limits.length) {
    rect(start, top, w - start - 8, y(limits[1]) - top, {fill: peach, opacity: 0.045});
    rect(start, y(limits[0]), w - start - 8, bottom - y(limits[0]), {fill: peach, opacity: 0.045});
  }
  const tick = (d, fill) => text(start - 12, y(d) + 4, difference(c, d), {...right, fill, 'font-size': size});
  for (let d = min; d <= max; d += c.tick) {
    if (d && limits.some(limit => Math.abs(y(limit) - y(d)) < 16)) continue;
    line(start, y(d), w - 8, y(d), {stroke: d ? '#2b414a' : muted, opacity: d ? 0.55 : 0.68});
    tick(d, d ? muted : ink);
  }
  for (const limit of limits) {
    tick(limit, peach);
    line(start, y(limit), w - 8, y(limit), {stroke: peach, 'stroke-dasharray': '5 4', opacity: 0.82});
  }
  line(end, top, end, bottom, {stroke: muted, opacity: 0.3});
  const [above, below] = c.id === 'machining' ? ['HIGH', 'LOW'] : ['SLOWER', 'FASTER'];
  text(start + 6, top + 11, above, {...left, 'font-size': 11, fill: peach});
  text(start + 6, bottom - 4, below, {...left, 'font-size': 11, fill: limits.length ? peach : aqua});
}

function strands(c, v, {path, circle, act}, {start, end, y, zero}) {
  const length = end - start;
  const selected = v.selected;
  const select = v.controls.at(-1).change;
  // Spread tied observations along the horizontal handles only. The signed
  // coordinate at the tip is exact, even when many records have the same value.
  function thread(p, i) {
    const pinned = p === selected;
    const stroke = pinned ? lime : colorOf(p);
    const t = (i * 0.61803398875) % 1;
    const a = start + length * (0.10 + 0.54 * t);
    const b = start + length * (0.36 + 0.54 * t);
    const tip = y(p.delta);
    const d = `M${start},${zero} C${a},${zero} ${b},${tip} ${end},${tip}`;
    const opacity = pinned ? 1 : !p.focus ? 0.12 : v.points.length < 40 ? 0.78 : 0.51;
    const node = path(d, {stroke, 'stroke-width': pinned ? 2.6 : 1.15, 'stroke-opacity': opacity,
      'stroke-linecap': 'round', 'data-thread': p.id});
    act(node, `${p.id}: ${p.pair}, ${difference(c, p.delta)} ${c.unit} · ${p.status}`, select(i));
    circle(end, tip, pinned ? 4.7 : 2, {...passive, fill: stroke, opacity,
      stroke: pinned ? bg : 'none', 'stroke-width': 1.6});
  }
  v.points.forEach((p, i) => { if (p !== selected) thread(p, i); });
  thread(selected, v.points.indexOf(selected));
  circle(start, zero, 7, {...passive, fill: bg, stroke: muted});
  circle(start, zero, 2.8, {...passive, fill: ink});
  circle(end, y(selected.delta), 8, {...passive, fill: 'none', stroke: lime, opacity: 0.7});
}

const dotThreshold = 20;
function profile(c, v, {w, text, line, circle, path, act}, {top, bottom, end, y}) {
  const x = end + 13, width = w - x - 10;
  const sparse = v.points.length < dotThreshold;
  text(x + width / 2, 16, sparse ? 'DOTS' : 'DENSITY', {fill: blue, 'font-size': 11});
  line(x, top, x, bottom, {stroke: blue, opacity: 0.4});
  if (sparse) {
    const stacks = new Map();
    v.points.forEach((p, i) => {
      const level = stacks.get(p.delta) || 0;
      stacks.set(p.delta, level + 1);
      const dot = circle(x + 7 + level * 11, y(p.delta), 4,
        {fill: p === v.selected ? lime : colorOf(p), stroke: bg});
      act(dot, `${p.id}: ${p.pair} · ${p.status}`, v.controls.at(-1).change(i));
    });
    return;
  }

  // Biweight kernel with compact support. Scaling to the peak cancels the
  // normalising constant. The nested contours are fractions of that width.
  const [min, max] = c.domain;
  const samples = Array.from({length: 225}, (_, i) => {
    const d = max - (max - min) * i / 224;
    let weight = 0;
    for (const p of v.points) {
      const u = (d - p.delta) / c.bandwidth;
      if (Math.abs(u) < 1) weight += (1 - u * u) ** 2;
    }
    return {py: y(d).toFixed(2), weight};
  });
  const peak = Math.max(...samples.map(p => p.weight));
  const contours = Math.max(6, Math.round(width / 11));
  for (let i = contours; i > 0; i--) {
    const scale = width * i / (contours * peak);
    const d = 'M' + samples.map(p => `${(x + scale * p.weight).toFixed(2)},${p.py}`).join('L');
    path(d, i === contours
      ? {'data-profile': 'density', stroke: blue, 'stroke-width': 1.6, fill: blue, 'fill-opacity': 0.13}
      : {stroke: blue, 'stroke-width': 0.8, opacity: 0.4});
  }
}

function inspector(c, v, {text, line, w, h}) {
  const p = v.selected, compact = w < 440;
  const base = h - (compact ? 14 : 18);
  const upper = compact ? base - 21 : base;
  line(8, upper - 18, w - 8, upper - 18);
  text(8, upper, compact ? p.id : `${p.id} · ${p.status}`, {...left, fill: lime});
  if (compact) text(w - 8, upper, p.status, {...right, fill: colorOf(p)});
  text(compact ? 8 : w / 2, base, p.pair, {...(compact ? left : {}), fill: ink, 'font-size': w >= 560 ? 15 : 12});
  text(w - 8, base, `${difference(c, p.delta)} ${c.unit}`, {...right, fill: lime, 'font-weight': 600});
}

function draw(c, s, v, g) {
  const f = frame(c, g.w, g.h);
  axes(c, v, g, f);
  profile(c, v, g, f);
  strands(c, v, g, f);
  inspector(c, v, g);
}

const cases = [etl, machining, inference].map(c => ({
  ...c,
  guide: `${c.guide} Only the tip measures change; curves are not journeys. Lime marks the selected pair. A wider blue profile means more nearby values, including dimmed threads.`,
  method: `${c.method} The side profile uses a biweight kernel with radius ${c.id === 'machining' ? mm(c.bandwidth) : c.bandwidth} ${c.unit}, scaled to its own peak. Below ${dotThreshold} records, each dot is one observation instead. Counts always come from the raw pairs.`,
}));
export const fan = {cases, view, draw, valid};