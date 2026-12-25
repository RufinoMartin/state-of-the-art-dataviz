// Stable numeric IDs are also the saved selections. Values are whole units,
// not rounded percentages. Each pair describes the same population.
const reading = 'Each circle is 100% of its own total. Area shows share. Select a cell or a row to highlight the same group in both circles. The ranking subtracts the first share from the second in percentage points (pp). Position and texture carry no value. ';

export const cases = [
  {
    id: 'gpu', title: 'AI compute', initial: [1],
    question: ['What uses the most time', 'and what costs the most?'],
    context: 'GPU-hours and compute charges by workload', period: 'June 2026',
    group: 'Workload', metrics: ['GPU-hours', 'Compute cost'], units: ['GPU-hours', 'CHF'],
    heading: 'Cost share − hour share',
    guide: reading + 'Compare Training with Serving. Which uses more GPU-hours, and which costs more?',
    why: 'The biggest user of GPU time need not have the biggest bill. The maps show each workload’s share of both totals. To compare prices alone, use a table of CHF per GPU-hour.',
    method: 'One row per workload. One GPU running for one hour counts as one GPU-hour. Charges cover GPU rental only. Each workload has a different mix of hardware and rental terms. The figures say nothing about model quality or useful work per hour.',
    origin: 'Synthetic compute ledger. Fixed monthly hours multiplied by blended rates of CHF 3, 1.50, 2, 1.25, 1.50 and 0.50 per GPU-hour in source ID order. No storage, network or tax charges.',
    items: [
      {id:1, name:'Training', values:[32000,96000]},
      {id:2, name:'Serving', values:[40000,60000]},
      {id:3, name:'Tuning', values:[12000,24000]},
      {id:4, name:'Scoring', values:[8000,10000]},
      {id:5, name:'Search', values:[6000,9000]},
      {id:6, name:'Tests', values:[2000,1000]}
    ]
  },
  {
    id: 'exposure', title: 'Loans', initial: [2],
    question: ['Where does loss share', 'exceed exposure share?'],
    context: 'Loan exposure and expected 12-month loss in CHF', period: '30 Jun 2026',
    group: 'Sector', metrics: ['Exposure', 'Expected loss'], units: ['CHF', 'CHF'],
    heading: 'Loss share − exposure share',
    guide: reading + 'Compare Retail with Property. A large share of expected loss is not the probability of default.',
    why: 'Two views of the same loan book show which sectors account for more of the loss estimate than of lending. Use a rate table to compare expected loss per franc lent.',
    method: 'One row per borrower sector. Exposure is outstanding principal at the snapshot. Expected loss is a model estimate for the following 12 months, not an observed loss. Assume constant balances, no discounting and no new lending.',
    origin: 'Synthetic bank loan book. Multiply sector balances by assumed 12-month loss rates of 0.5%, 2.5%, 1%, 1.5%, 0.6% and 0.1% in source ID order. The rates include assumed recoveries. No borrower records.',
    items: [
      {id:1, name:'Property', values:[180000000,900000]},
      {id:2, name:'Retail', values:[70000000,1750000]},
      {id:3, name:'Industry', values:[125000000,1250000]},
      {id:4, name:'Transit', values:[50000000,750000]},
      {id:5, name:'Health', values:[55000000,330000]},
      {id:6, name:'Energy', values:[20000000,20000]}
    ]
  },
  {
    id: 'traffic', title: 'API traffic', initial: [2],
    question: ['Which route sends the most', 'data in the fewest calls?'],
    context: 'API calls and outbound response bodies by endpoint', period: '14 Sep 2026 · UTC',
    group: 'Endpoint', metrics: ['API calls', 'Egress'], units: ['calls', 'MB'],
    heading: 'Egress share − call share',
    guide: reading + 'Select /export, then /search. The gaps compare traffic shares, not average response times.',
    why: 'A rarely called route can dominate outbound traffic. Paired maps keep those small call counts in view. Use bars of MB per call to compare average payload sizes.',
    method: 'One row per endpoint for one UTC day. Count each completed call once, including retries. Egress counts compressed response bodies only, excluding headers and transport overhead. One MB is 1,000,000 bytes. No billing rates are assumed.',
    origin: 'Synthetic gateway log totals. Multiply fixed call counts by mean transmitted body sizes of 45,000, 7,500,000, 90,000, 400,000, 38,000 and 1,000 bytes in source ID order.',
    items: [
      {id:1, name:'/search', values:[4000000,180000]},
      {id:2, name:'/export', values:[50000,375000]},
      {id:3, name:'/items', values:[2500000,225000]},
      {id:4, name:'/images', values:[450000,180000]},
      {id:5, name:'/feed', values:[1000000,38000]},
      {id:6, name:'/status', values:[2000000,2000]}
    ]
  }
];
