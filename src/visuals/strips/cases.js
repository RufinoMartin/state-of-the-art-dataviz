// Each model returns the unrounded margin and minimum first input required.
const num=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format;
const input=(label,max,step,unit,min=0)=>({label,min,max,step,format:n=>num(n)+unit});
const origin='Synthetic model v1. The assumptions below are illustrative, not cost estimates, hardware ratings or a forecast.';
const guide='Move a handle or focus it and press an arrow key. Each row varies just that input across its labelled range. The three lime dots report the same current result. The dotted horizontal line is zero; above it the target is met. A hollow ring is the pinned combination, not a point on the new curve. Every strip shares the same vertical scale.';
const why='A steep region shows where a small input change matters most, given the other two settings. Slopes depend on the chosen ranges. Use a scenario table for comparing several fixed bundles. These are deterministic margins, not probabilities.';
export const cases=[
 {id:'automation',title:'Automation',question:['When does automation','pay for itself?'],context:'Reconciliation · CHF saved',period:'One year',
  inputs:[input('Annual volume',30000,100,' items'),input('Exception rate',40,1,'%'),input('Review time',20,1,' min')],
  base:[10000,10,5],challenge:[20000,25,9],cta:'Test a queue with expensive exceptions',unit:'CHF',thresholdLabel:'Items to break even',
  method:'An item takes 2 manual minutes at CHF 60/hour. Only exceptions need review after automation. Savings = volume × (2 − exception fraction × review minutes) − CHF 12,000 annual fixed cost. Labour time is valued at cost, not necessarily cash released. The threshold rounds up to whole items, independently of slider steps.',
  solve:([n,p,m])=>{const cents=200-p*m;return {result:(n*cents-1200000)/100,threshold:cents>0?Math.ceil(1200000/cents):null,detail:['Per item',num(cents/100)+' CHF']};},
  explain:({result,threshold})=>threshold===null?'Review time consumes all the saving per item. No volume can cover the fixed cost.':threshold>30000?`Break-even takes ${num(threshold)} items, beyond the range shown.`:`At ${num(threshold)} items the annual fee is covered. This volume ${result>=0?'saves':'costs an extra'} CHF ${num(Math.abs(result))} per year.`},
 {id:'cache',title:'Prompt cache',question:['Will cached prompts','save money?'],context:'LLM input · net saving in CHF',period:'One month',
  inputs:[input('Input volume',4000,10,' M tokens'),input('Cache hits',100,1,'%'),input('Discount',100,1,'%')],
  base:[1500,50,60],challenge:[1500,18,60],cta:'Test a lower hit rate',unit:'CHF',thresholdLabel:'Break-even (M tokens)',
  method:'Assume CHF 2 per million input tokens and a CHF 600 monthly cache fee. Net saving = input volume in millions × 2 × fraction of input tokens served from cache × discount fraction − 600. Misses cost the standard rate. Output, setup and write costs do not change. Round the threshold up to a whole million tokens.',
  solve:([n,p,d])=>({result:(2*n*p*d-6000000)/10000,threshold:p*d?Math.ceil(6000000/(2*p*d)):null,detail:['Cache hits',num(n*p/100)+' M tokens']}),
  explain:({threshold,result})=>threshold===null?'No input discount is realised. More volume cannot recover the fee.':`The cache ${result<0?'costs an extra':'saves'} CHF ${num(Math.abs(result))} this month. Break-even: ${num(threshold)} million input tokens.`},
 {id:'capacity',title:'GPU pool',question:['Can the training run','finish by dawn?'],context:'Capacity margin · GPU minutes',period:'Six hours · 16 GPUs available',
  inputs:[input('GPUs',16,1,' units',1),input('Useful time',100,1,'%'),input('Training work',4000,10,' GPU min',100)],
  base:[8,75,1800],challenge:[16,30,1800],cta:'Try the full pool at 30% utilisation',unit:'GPU min',thresholdLabel:'Minimum GPUs',
  method:'Each GPU contributes 360 minutes times the useful fraction. Subtract the required GPU minutes. Assume work splits evenly and the useful fraction covers all overheads. Round the required pool up. Communication costs can change with pool size, so this is a capacity bound, not a runtime forecast.',
  solve:([n,p,m])=>({result:(n*p*360-m*100)/100,threshold:p?Math.ceil(m*100/(p*360)):null,detail:['Available GPUs','16']}),
  explain:({threshold,result})=>threshold===null?'At zero useful time no pool can finish the work.':threshold>16?`Even the full pool falls short. The run needs ${threshold} GPUs, ${threshold-16} more than available.`:`${threshold} GPUs are required. The current pool has a ${num(Math.abs(result))} GPU minute ${result<0?'shortfall':'surplus'}.`}
].map(c=>({...c,initial:[...c.base,...c.base],guide,why,origin}));