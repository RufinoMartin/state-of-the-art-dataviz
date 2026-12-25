// All windows use inclusive, zero-based sample indices. No imputation.
export function validate(c) {
  const n = c.labels.length;
  if (n < 2 || new Set(c.labels).size !== n || c.series.length !== 5 ||
      new Set(c.series.map(s => s.name)).size !== c.series.length) throw Error('Bad categories or dates');
  for (const {values} of c.series) {
    if (values.length !== n || !Array.from(values).every(v => Number.isSafeInteger(v) && v >= 0)) {
      throw Error('Invalid or missing count');
    }
  }
  return c;
}

export const sum = values => values.reduce((a,b) => a+b,0);

/** Keep each band's id stable even when the ranking changes. */
export function rank(c, start, end) {
  if (![start,end].every(Number.isInteger) || start < 0 || end >= c.labels.length || start > end) {
    throw new RangeError('Invalid time window');
  }
  const rows = c.series.map(({name,values},i) => ({i,name,value:sum(values.slice(start,end+1))}));
  rows.sort((x,y) => y.value - x.value);
  rows.forEach((r,i) => r.rank = i && rows[i-1].value === r.value ? rows[i-1].rank : i+1);
  return rows;
}
