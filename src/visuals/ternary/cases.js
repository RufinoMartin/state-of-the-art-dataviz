// Each row: period, recorded total, then raw quantities in corner order (top, left, right).
const guide = 'Each corner is 100% of one part. Follow the three coloured lines from the lime dot to read its shares. The trail brightens towards the selection. The diamond marks the comparison; use the slider arrows to step.';
const method = 'Only complete, nonnegative parts that sum to the recorded positive total get a point. Their unrounded shares weight the three corners. Differences in shares are in percentage points (pp).';

export const cases = [
  {
    id: 'engineering', title: 'Engineering', question: ['What gave way as', 'incident hours rose?'],
    period: '12 sprints', context: 'Team hours booked per two-week sprint',
    initial: [8, 0], parts: ['Features', 'Maintenance', 'Incidents'], unit: 'h', time: 'Sprint',
    guide: `${guide} Compare the shares with the hours: the team grows during the year.`,
    why: 'The trail shows which work lost share as incidents rose. A line chart would show the number of hours on one task more directly.',
    method: `${method} Each booked hour belongs to just one work type. Unbooked time is outside the total.`,
    origin: 'Synthetic timesheets for a growing team. A surge in incident work overlaps a staffing increase. The records say nothing about productivity.',
    records: [
      ['S01', 400, 288, 88, 24], ['S02', 400, 256, 120, 24], ['S03', 400, 220, 128, 52],
      ['S04', 400, 204, 100, 96], ['S05', 400, 228, 60, 112], ['S06', 500, 230, 95, 175],
      ['S07', 500, 195, 90, 215], ['S08', 600, 210, 72, 318], ['S09', 800, 336, 192, 272],
      ['S10', 800, 384, 176, 240], ['S11', 800, 448, 200, 152], ['S12', 800, 520, 160, 120]
    ]
  },
  {
    id: 'corpus', title: 'Training corpus', question: ['Which batch first', 'missed a mix limit?'],
    period: '12 batches', context: 'LLM training data · millions of tokens',
    initial: [11, 0, 0], parts: ['Web', 'Code', 'Books'], unit: 'M tokens', time: 'Batch',
    target: [50, 30, 20], tolerance: 6,
    guide: `${guide} Show limits to see the allowed mixes. Points on the boundary pass.`,
    why: 'The hexagon tests all three shares at once. Check token counts alongside it: a larger batch can supply more code even as its share falls.',
    method: `${method} Count each training token under one source. Compare each batch with its targets: 50% web, 30% code and 20% books, each within ±6 pp.`,
    origin: 'Synthetic LLM training batches after deduplication. The source targets illustrate a sampling policy, not a measure of model quality.',
    records: [
      ['B01', 400, 200, 120, 80], ['B02', 500, 280, 125, 95], ['B03', 600, 318, 156, 126],
      ['B04', 500, 240, 180, 80], ['B05', 800, 368, 312, 120], ['B06', 600, 204, 276, 120],
      ['B07', 400, 116, 156, 128], ['B08', 500, 180, 125, 195], ['B09', 600, 288, 114, 198],
      ['B10', 800, 472, 152, 176], ['B11', 700, 385, 210, 105], ['B12', 600, 312, 162, 126]
    ]
  },
  {
    id: 'liquidity', title: 'Bank treasury', question: ['Did the liquid asset', 'mix return by year-end?'],
    period: 'Jan–Dec', context: 'Bank treasury · month-end balances in USD millions',
    initial: [11, 0], parts: ['Reserves', 'T-bills', 'Bonds'], unit: 'USD m', time: 'Month',
    guide: `${guide} Compare August and December with January. July’s balance report is missing.`,
    why: 'The trail shows how the bank split its buffer across three assets. Similar shares can mask a smaller buffer, so compare the totals too.',
    method: `${method} Add central bank reserves and the market values of Treasury bills and government bonds at month-end. Leave July blank rather than interpolating.`,
    origin: 'Synthetic treasury snapshots for one bank. The balances exclude haircuts and cash outflows, so they cannot establish regulatory liquidity coverage.',
    records: [
      ['Jan', 1000, 500, 350, 150], ['Feb', 1100, 627, 330, 143], ['Mar', 1200, 744, 240, 216],
      ['Apr', 1100, 583, 187, 330], ['May', 1000, 380, 210, 410], ['Jun', 900, 216, 234, 450],
      ['Jul', null, null, null, null], ['Aug', 700, 112, 203, 385], ['Sep', 700, 154, 280, 266],
      ['Oct', 800, 240, 376, 184], ['Nov', 900, 378, 387, 135], ['Dec', 800, 384, 256, 160]
    ]
  }
];