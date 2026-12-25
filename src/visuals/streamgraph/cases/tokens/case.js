// A single tokenizer and a single workload tag per completed request.
export function tokens() {
  const labels = Array.from({length:21},(_,i) => String(i+1)+' Apr');
  const weekly = [1.04,1.21,1.06,1.14,.91,.42,.38];
  const lift = [275,355,408,287,222,86,59];
  const series = ['Search','Code assist','Reports','Chat','Translation'].map((name,i) => ({
    name,values:labels.map((_,day) => {
      const base = [171,72,103,120,56][i];
      const index = (day+2*i)%7;
      const season = i===2 && day%7===4 ? 1.8 : 1;
      const trend = day<7 ? 0.92 : day<14 || i===1 ? 1 : 0.89;
      const volume = base * weekly[day%7] * season * trend + (index-3)*2;
      return Math.round(volume) + (i===1 && day>=14 ? lift[day-14] : 0);
    })
  }));
  return {
    id:'tokens',title:'LLM usage',icon:'chip',real:false,
    question:['Did token usage rise','across the board?'],
    context:'LLM gateway · output only', period:'1 – 21 April', unit:'Million tokens', singular:'workload',
    labels,series,presets:[['All days',0,20],['Launch week',14,20],['Prior week',7,13]],
    palette:['#c3a1ff','#d5fe66','#77c1ff','#ffaf70','#75fadd'],
    prompt:'Compare the Code assist rollout with the previous week.',
    origin:'Synthetic gateway v1. Three weekly cycles with a quieter weekend, a reporting peak every seventh day starting on day 5, and a fixed Code assist rollout from 15 April. Other workloads taper in week three. No provider logs.',
    method:'Daily output in whole millions of tokens, using one tokenizer and one workload per request. Input and cached prompt tokens are excluded. Compare the selection with the preceding window of equal length when available. A rise does not establish adoption, cost or causality.',
    tradeoff:'A rising total can hide shrinking workloads. Follow the lime band through rollout week, then isolate another workload against zero to check its direction.'
  };
}