// Reusable read-only traffic adapter; never synthesize real-world travel times.
// CHART fields: id, name, statsState, travelTimeSecs, updateTime.
export const trafficMaxAge=10*60*1000;
export const trafficRefreshMs=5*60*1000;
export function trafficTimestamp(value){
 if(typeof value==='number')return value>1e12?value:NaN;
 if(typeof value!=='string')return NaN;
 // Reject ambiguous local timestamps until server normalizes them with an offset.
 if(!/(Z|[+-]\d{2}:\d{2})$/.test(value))return NaN;
 return Date.parse(value);
}
export function routeReading(row,now=Date.now()){
 const observed=trafficTimestamp(row?.updateTime);
 if(row?.statsState!=='DATA_OK'||!Number.isFinite(row.travelTimeSecs)||row.travelTimeSecs<=0||!Number.isFinite(observed)||observed>now||now-observed>trafficMaxAge)return null;
 return {name:String(row.name||''),minutes:Math.ceil(row.travelTimeSecs/60),observed,source:'MDOT CHART'};
}
export function bridgeRoute(rows){
 // Exact named origin/destination and loop, never substitute a different direction.
 return Array.isArray(rows)?rows.find(r=>/^I-95\/I-495 Outer Loop, Woodrow Wilson Br to US 50$/i.test(r.name||'')):null;
}
export function boardLines(rows,now=Date.now()){
 const r=routeReading(bridgeRoute(rows),now);
 return r?['I-95 / I-495 OUTER LOOP','WILSON BR TO US 50: '+r.minutes+' MIN','MDOT CHART • '+new Date(r.observed).toISOString().slice(11,16)+' UTC']:['I-95 / I-495 OUTER LOOP','LIVE TIME UNAVAILABLE','CHECK OFFICIAL 511'];
}
export function createTrafficReader({url,fetcher=fetch,onChange,clock=Date.now}={}){
 let rows=[],last=-Infinity,pending=false,disposed=false,controller=null;
 async function refresh(){
  if(!url||pending||disposed||clock()-last<trafficRefreshMs)return;
  pending=true;last=clock();controller=new AbortController();
  try{const response=await fetcher(url,{signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error('traffic unavailable');const body=await response.json();rows=Array.isArray(body)?body:[];}catch{rows=[];}finally{pending=false;if(!disposed)onChange?.(boardLines(rows,clock()));}
 }
 return {tick(){if(disposed)return;onChange?.(boardLines(rows,clock()));void refresh();},dispose(){disposed=true;controller?.abort();}};
}
