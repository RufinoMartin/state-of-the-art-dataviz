import {rank,sum} from './model.js';

export const fmt = n => n.toLocaleString('en-US');
export const initial = c => ({start:0,end:c.labels.length-1,solo:-1,pin:-1});
export const encodeState = (c,s) => `#${c.id}/${s.start}-${s.end}/${s.solo}/${s.pin}`;
export function decodeState(c,hash) {
  const match = /^#([a-z]+)\/(\d+)-(\d+)\/(-1|\d+)\/(-1|\d+)$/.exec(hash);
  if(!match || match[1]!==c.id) return initial(c);
  const [start,end,solo,pin]=match.slice(2).map(Number);
  if(start>end || end>=c.labels.length || solo>=c.series.length || (pin!==-1 && (pin<start || pin>end))) return initial(c);
  return {start,end,solo,pin};
}

export function periodName(c,{start,end}) {
  if(c.id==='support') return c.labels[start]+' – '+c.labels[end].slice(0,2)+':59';
  if(start===end) return c.labels[start];
  if(c.id==='tokens') return `${start+1} – ${end+1} Apr`;
  return `${c.labels[start]} – ${c.labels[end]}`;
}

// Describe the same inclusive rows used by the ranking. A pinned sample is
// inspected separately; pinning never silently replaces a time window.
export function reading(c,s) {
  const {start,end,solo}=s;
  const selected=rank(c,start,end), [first,second]=selected;
  const total=sum(selected.map(r=>r.value));
  if (!total) return 'No observations above zero in this window.';
  if (c.id==='tokens' && end-start+1<=start) {
    const i=solo<0 ? 1 : solo;
    const prior=rank(c,start-(end-start+1),start-1);
    const delta=selected.find(r=>r.i===i).value-prior.find(r=>r.i===i).value;
    const rest=total-sum(prior.map(r=>r.value))-delta;
    const change=n=>n===0?'was flat':`${n>0?'rose':'fell'} by ${fmt(Math.abs(n))} million tokens`;
    const interval=start===end?'day':`${end-start+1} days`;
    return `Compared with the previous ${interval}, ${c.series[i].name} ${change(delta)}; the rest of the gateway ${change(rest)}.`;
  }
  if(solo>=0) {
    const row=selected.find(r=>r.i===solo);
    const peak=Math.max(...c.series[solo].values.slice(start,end+1));
    return `${row.name} accounts for ${(100*row.value/total).toFixed(1)}% of ${c.unit.toLowerCase()} in this window. Peak: ${fmt(peak)} (${c.labels[c.series[solo].values.indexOf(peak,start)]}).`;
  }
  if(first.value===second.value) return `${selected.filter(r=>r.rank===1).map(r=>r.name).join(' and ')} share first place with ${fmt(first.value)} each.`;
  if(c.id==='support' && ((start===7&&end===10)||(start===17&&end===20))) {
    const other=start===7?rank(c,17,20)[0]:rank(c,7,10)[0];
    return `${start===7?'Morning':'Evening'} leader: ${first.name} (${fmt(first.value)} tickets). ${start===7?'Evening':'Morning'} leader: ${other.name} (${fmt(other.value)}).`;
  }
  if (c.id==='parks' && start===5 && end===7) {
    const year=rank(c,0,11)[0], now=selected.find(r=>r.i===year.i);
    return `${first.name} takes first place in summer. ${year.name}, the annual leader, drops to ${['','first','second','third','fourth','fifth'][now.rank]}.`;
  }
  if(start===0 && end===c.labels.length-1) {
    const verb=c.id==='parks'?'leads the year':c.id==='support'?'leads the day':'leads overall';
    return `${first.name} ${verb}, ${fmt(first.value-second.value)} ${c.id==='parks'?'visits':c.id==='support'?'tickets':'million tokens'} ahead of ${second.name}.`;
  }
  return `${first.name} leads ${periodName(c,s)} with ${fmt(first.value)} ${c.unit.toLowerCase()}, ${fmt(first.value-second.value)} more than ${second.name}.`;
}