// Slopes are calculated on each positive thickness *before* stacking.
// The harmonic mean handles local extrema without inventing negative layers.
function tangent(v,i) {
  if (!i || i === v.length-1) return 0;
  const a=v[i]-v[i-1], b=v[i+1]-v[i];
  return a*b<=0 ? 0 : 2*a*b/(a+b);
}

/** A centered silhouette, or a single series with a flat zero baseline. */
export function layout(series,width,height,solo=-1) {
  const count=series[0].values.length, step=width/count;
  const totals=Array.from({length:count},(_,i)=>series.reduce((n,s)=>n+s.values[i],0));
  const scale=height/Math.max(1,...(solo<0 ? totals : series[solo].values));
  const bands=series.map(()=>[]);
  for(let i=0;i<count;i++) {
    const x=step*(i+0.5);
    let top=(height-scale*totals[i])/2;
    let slope=-scale*series.reduce((n,s)=>n+tangent(s.values,i),0)/2;
    series.forEach(({values},j)=>{
      const size=scale*values[i], delta=scale*tangent(values,i);
      if (solo>=0) { top=height-size; slope=-delta; }
      bands[j].push({x,top,bottom:top+size,dt:slope,db:slope+delta});
      top+=size;
      slope+=delta;
    });
  }
  return {bands,scale,step};
}

const coord = n => Math.round(n*100)/100;

// A constant fraction of the gap between the same two cubic boundaries.
export function contour(band,fraction,reverse=false) {
  const step=2*band[0].x;
  const pts=band.map(p=>({x:p.x,y:p.top+(p.bottom-p.top)*fraction,
    d:(p.dt+(p.db-p.dt)*fraction)*(reverse?-1:1)/3}));
  if(reverse) pts.reverse();
  const sign=reverse?-1:1, dx=sign*step/3;
  let path=(reverse?'L':'M')+coord(pts[0].x-sign*step/2)+','+coord(pts[0].y);
  path+=`L${coord(pts[0].x)},${coord(pts[0].y)}`;
  for(let i=1;i<pts.length;i++) {
    const a=pts[i-1], b=pts[i];
    path+=`C${coord(a.x+dx)},${coord(a.y+a.d)} ${coord(b.x-dx)},${coord(b.y-b.d)} ${coord(b.x)},${coord(b.y)}`;
  }
  return path+`L${coord(pts.at(-1).x+sign*step/2)},${coord(pts.at(-1).y)}`;
}

export function ribbon(band) {
  return contour(band,0)+contour(band,1,true)+'Z';
}
