// Fixed scenario, v1. Hourly means plus smooth peaks; no random input.
export function support() {
  const labels = Array.from({length:24},(_,h) => String(h).padStart(2,'0')+':00');
  const series = [
    ['Statements',5,[11,2,66],[16,1.6,34]],
    ['Account access',7,[8.6,1.5,155],[14,2.3,28]],
    ['Card payments',6,[12,2.1,30],[19,1.9,138]],
    ['Transfers',3,[10,1.9,16],[16.5,2,57]],
    ['Investing',4,[7.5,2,18],[16.4,1.4,52]]
  ].map(([name,base,...peaks]) => ({name,values:labels.map((_,hour) =>
    Math.round(base + peaks.reduce((v,[peak,width,height]) =>
      v + height*Math.exp(-0.5*((hour-peak)/width)**2),0)))}));
  return {
    id:'support', title:'Bank support', icon:'headphones', real:false,
    question:['Does the evening shift','need the same skills?'],
    context:'Mobile banking', period:'One weekday', unit:'New tickets', singular:'issue',
    labels, series, presets:[['Full day',0,23],['Morning',7,10],['Evening',17,20]],
    palette:['#c1a3ff','#9de9ff','#cefc5b','#ffbd6b','#5af7d9'],
    prompt:'Compare Morning and Evening to see which requests dominate.',
    origin:'Synthetic · Support desk v1. Each hourly count is a fixed base plus two bell-shaped peaks, rounded once. Parameters are in the case source. No customer data.',
    method:'Each ticket counts once, by arrival hour and primary issue. The label 07:00 covers 07:00–07:59. Morning is 07:00–10:59; evening is 17:00–20:59. Ticket volume alone cannot determine staffing without handling times and service targets.',
    tradeoff:'The two peaks can look similar in total while their mix differs. Compare the four-hour windows for skill mix. For exact hour-by-hour staffing, use a workload table with handling times.'
  };
}