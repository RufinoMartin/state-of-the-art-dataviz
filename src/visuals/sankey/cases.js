// Counts indexed by [source][middle][destination]. Expand each complete
// path into individual records, never inferred joins of adjacent links.
function records(runs) {
  const rows = [];
  runs.forEach((source, a) => source.forEach((stage, b) => stage.forEach((count, d) => {
    for (let i = 0; i < count; i++) {
      rows.push({id: rows.length + 1, path: [a, b, d], quantity: 1});
    }
  })));
  return rows;
}

const reading = 'Read down. Width shows quantity; colour follows the source. Top figures give full intakes. Figures below count only the bright paths. ';
const percentages = ' “Of all” uses the full intake. “Of selected” uses the chosen source, or all if none is singled out. The middle filter changes only the numerator. Percentages round to one decimal.';

// Each state is [source, middle stage, measure]. Zero traces every branch
// at that stage. The measure changes labels only, never ribbon widths.
export const cases = [
  {
    id: 'invoices', title: 'Invoices', initial: [1, 0, 0],
    question: ['Which channel has', 'the most late payments?'],
    context: 'Invoices due in June · status at 30 June', period: 'June 2026',
    stages: [['Portal', 'Email', 'Post'], ['Automatic', 'Manual'], ['On time', 'Paid late', 'Open']],
    headings: ['Intake', 'Review', 'Status'], unit: 'Invoices',
    guide: reading + 'Trace Portal, then Post. Switch from counts to % of selected to compare the share paid late within each channel.',
    why: 'The widest late-payment path need not come from the channel with the highest late rate. Bars compare rates more precisely but hide the review split.',
    method: 'One record per invoice due in June. Paid by the due date, paid after it by 30 June, or unpaid at the close of 30 June. Open invoices stay in the denominator. Review type does not establish cause.' + percentages,
    origin: 'Synthetic invoice register v1. Fixed path counts give the portal high volume and post a heavier manual workload. No live payment data.',
    records: records([
      [[450,45,25], [85,75,20]],
      [[80,10,10], [140,85,25]],
      [[20,0,0], [58,54,18]]
    ])
  },
  {
    id: 'routing', title: 'LLM routing', initial: [0, 1, 0],
    question: ['Which tasks need', 'the most human review?'],
    context: 'LLM requests by task and model tier', period: '8 Jun 2026',
    stages: [['Summaries', 'Code', 'Extraction'], ['Compact', 'Large'], ['Returned', 'Human review', 'Blocked']],
    headings: ['Task', 'Tier', 'Outcome'], unit: 'Requests',
    guide: reading + 'Compare Compact with Large. Follow Human review back to the task that adds the most work to each queue.',
    why: 'The two tiers send different tasks to reviewers. Tracing a task through both shows where to assign specialists. Bars suffice for total queue sizes.',
    method: 'One request, one chosen model tier and one initial outcome: returned directly, sent to a reviewer or blocked. Requests are not tokens. Task mix differs by tier, so review counts do not measure model quality.' + percentages,
    origin: 'Synthetic LLM routing log. Fixed task, tier and outcome counts. No prompts or model responses.',
    records: records([
      [[795,45,10], [140,8,2]],
      [[120,35,5], [310,112,18]],
      [[267,125,8], [84,14,2]]
    ])
  },
  {
    id: 'payments', title: 'Bank payments', initial: [0, 0, 0],
    question: ['Which check has more', 'payments on hold?'],
    context: 'Outgoing bank payments · status at 17:00', period: '30 Jun 2026',
    stages: [['Mobile', 'Business', 'Branch'], ['Standard', 'Enhanced'], ['Sent', 'Rejected', 'Held']],
    headings: ['Source', 'Check', 'Disposition'], unit: 'Payments',
    guide: reading + 'Compare Held under Enhanced and Standard to see where payments still need a decision. Rejected payments are closed.',
    why: 'The busiest payment channel may not fill the largest queue. Follow held payments back through each check to decide which team needs help. Use a list to clear individual holds.',
    method: 'One instruction received by 17:00 via the mobile app, business portal or branch. Count it once at the highest check reached. Sent and rejected are final; held means awaiting a decision at cutoff. Counts measure neither money at risk nor fraud.' + percentages,
    origin: 'Synthetic bank operations log. Fixed paths for one business day, with no customer or account data.',
    records: records([
      [[1250,30,20], [140,38,22]],
      [[660,34,6], [180,30,90]],
      [[195,5,0], [65,20,15]]
    ])
  }
];