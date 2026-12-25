// Integer UTC days keep the horizontal scale independent of daylight saving.
const day=s=>Date.parse(s+'T00:00:00Z')/86400000;
const date=d=>new Date(d*86400000).toISOString().slice(0,10);
const base=day('2026-06-03'), close=day('2026-03-31');
function expand(rows){
 const events=[];
 for(const [a,b,count,tag] of rows) for(let j=0;j<count;j++)events.push({id:events.length+1,a,b,tag});
 return events;
}
// Original and revised Wednesday windows, in weeks from 3 June.
const moves=expand([
 [2,6,2],[4,6,4],[5,6,6],[7,6,4],[8,6,2],[10,6,1],[6,8,2],[6,5,2],
 [0,1,3],[0,4,1],[1,3,2],[1,5,1],[2,4,3],[3,2,1],[3,7,2],[5,4,1],
 [7,9,3],[8,10,4],[8,12,1],[9,8,2],[10,11,2],[11,9,3],[12,10,1]
].map(([a,b,n])=>[base+a*7,base+b*7,n,'Production']));
const entries=expand([[0,-31,3],[0,-30,1],[0,-26,4],[0,-22,2],[0,-17,2],[0,-13,4],[0,-9,2],[0,-7,5],[0,-3,2],[0,-1,6],[0,0,3],[1,-4,2],[2,-1,2],[3,0,4],[5,0,2],[6,-3,1],[-9,-16,3],[-6,-21,2],[-3,-24,2],[-5,-7,1],[-2,-12,3],[-1,0,1],[-11,0,2],[1,7,1],[-4,-4,2]].map(([a,b,n])=>[close+a,close+b,n,'Journal']));
// [Snapshot date, immutable batch ID, training run dates]. A run can use
// several batches from the same snapshot or combine different snapshots.
const lineage=[];
for(const [snapshot,tag,runs] of [
 ['06-01','B01',['07-13','07-20','08-03']],
 ['06-01','B02',['07-13','08-03']],
 ['06-08','B03',['07-20','07-27']],
 ['06-08','B04',['07-13','07-20']],
 ['06-15','B05',['07-13','07-20','07-27','08-17']],
 ['06-15','B06',['07-13','07-27','08-10']],
 ['06-15','B07',['07-20','07-27']],
 ['06-22','B08',['07-20','07-27','08-03','08-10']],
 ['06-22','B09',['07-27','08-10']],
 ['06-29','B10',['07-20','08-03','08-17']],
 ['06-29','B11',['08-03','08-10','08-17']],
 ['07-06','B12',['07-13','08-03','08-10','08-17']],
 ['07-06','B13',['08-10','08-17']]
]) for(const run of runs)lineage.push({id:lineage.length+1,a:day('2026-'+snapshot),b:day('2026-'+run),tag});
export const cases=[
 {id:'releases',title:'Releases',question:['How many releases','moved to 15 July?'],context:'Production releases · original → revised',period:'Jun – Aug 2026',events:moves,focus:base+42,from:'Original',to:'Revised',
  method:'One record per rescheduled production release, from its original date to its latest planned date. Net change is arrivals minus departures. Unchanged releases are excluded, so the net is not the total workload or a deployment count.',
  why:'Delays and early moves can both add work to the same release window. Trace the dates that feed it before assigning engineers. Use bars for net changes alone.'},
 {id:'ledger',title:'Ledger',question:['How far back do','close-day entries reach?'],context:'Posting → effective date',period:'March close · 2026',events:entries,focus:close,from:'Posted',to:'Effective',
  method:'Each journal runs from its posting date to its effective date. A back-posting has an earlier effective date; a prior-month entry also crosses a calendar month. The marker at 31 March is the close. These are record counts, not monetary exposure or proof of error.',
  why:'Two entries posted together may affect different months. The linear calendar shows boundary crossings; use an ageing table to prioritise follow-up by elapsed days.'},
 {id:'training',title:'ML training',question:['Which runs used','the 15 June snapshot?'],context:'ML data lineage · snapshot → training run',period:'Jun – Aug 2026',events:lineage,focus:day('2026-06-15'),from:'Snapshot',to:'Run date',
  method:'Each row links one data batch to one training run. Each batch belongs to one snapshot. There is one run per run date. Count reused batches once by ID and runs once by date. Age is days from snapshot to run, not training duration.',
  why:'If a snapshot needs correction, follow its curves to find runs to check. Choose a run to trace its inputs. A table is better for looking up one batch ID.'}
].map(c=>({...c,date,dates:[...new Set(c.events.flatMap(e=>[e.a,e.b]))].sort((a,b)=>a-b),initial:[0,0],
  guide:'Each arrow points from '+c.from.toLowerCase()+' to '+c.to.toLowerCase()+'. Horizontal distance measures time. Height separates paths. A date includes either endpoint. Choose a route to inspect one date pair and open Data & sources for individual records.'+(c.id==='ledger'?' A ring marks the same day.':''),
  origin:c.id==='training'?'Synthetic training manifest. Fixed snapshot and run dates for each batch ID. No model or training data.':'Synthetic '+(c.id==='releases'?'release calendar':'journal register')+'. Fixed counts per date pair, expanded into numbered records in cases.js.'}));
