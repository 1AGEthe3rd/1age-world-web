// Internal normalized Oregon traffic contract, NOT the upstream ODOT XML/JSON schema.
// Only an authenticated, reviewed server decoder may produce these observations.
export const tripCheckSource='ODOT TripCheck';
export const refreshMs=Object.freeze({dms:60000,detector:120000});
export const maxAgeMs=Object.freeze({dms:180000,detector:360000});
export const unavailableBoard=Object.freeze(['PORTLAND AREA','LIVE DATA UNAVAILABLE','CHECK TRIPCHECK / 511']);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
export function observationTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value))return null;
 const n=Date.parse(value);return Number.isFinite(n)?n:null;
}
function fresh(value,kind,now){const n=observationTime(value);return n!==null&&n<=now&&now-n<=maxAgeMs[kind]?n:null;}
export function normalizeSnapshot(snapshot,kind,now=Date.now()){
 if(!Object.hasOwn(maxAgeMs,kind)||snapshot?.version!==1||snapshot.source!==tripCheckSource||snapshot.kind!==kind||!Array.isArray(snapshot.rows)||snapshot.rows.length>20000)return [];
 const seen=new Set(),duplicates=new Set(),accepted=[];
 for(const row of snapshot.rows){
  if(!id(row?.deviceId))continue;
  if(seen.has(row.deviceId)){duplicates.add(row.deviceId);continue;}seen.add(row.deviceId);
  const observed=fresh(row.observedAt,kind,now);
  if(observed===null||row.status!=='active')continue;
  const base={deviceId:row.deviceId,observedAt:row.observedAt,source:tripCheckSource};
  if(kind==='dms'){
   // Preserve the provider's page and line boundaries; no invented travel time or shortened warning.
   if(!Array.isArray(row.pages)||!row.pages.length||row.pages.length>8||row.pages.some(p=>!Array.isArray(p)||!p.length||p.length>5||p.some(s=>typeof s!=='string'||s.length>100||/[\u0000-\u001f\u007f]/.test(s))))continue;
   accepted.push({...base,pages:row.pages.map(p=>[...p])});
  }else{
   if(!Number.isFinite(row.speed)||row.speed<0||!['mph','km/h'].includes(row.speedUnit))continue;
   const speedKph=row.speedUnit==='mph'?row.speed*1.609344:row.speed;
   if(speedKph>160)continue;
   const volume=Number.isInteger(row.volume)&&row.volume>=0&&Number.isFinite(row.intervalSeconds)&&row.intervalSeconds>0?{vehicles:row.volume,intervalSeconds:row.intervalSeconds}:null;
   const occupancy=Number.isFinite(row.occupancyPercent)&&row.occupancyPercent>=0&&row.occupancyPercent<=100?row.occupancyPercent:null;
   accepted.push({...base,speedKph,volume,occupancyPercent:occupancy});
  }
 }
 return accepted.filter(r=>!duplicates.has(r.deviceId));
}
// Explicit operator-reviewed crosswalk between an inventory identifier and an API device ID.
export function selectReading(rows,binding,kind,now=Date.now()){
 if(!binding||binding.status!=='verified'||binding.kind!==kind||!id(binding.deviceId)||!id(binding.worldId)||!Array.isArray(rows))return null;
 const matches=rows.filter(r=>r.deviceId===binding.deviceId&&r.source===tripCheckSource&&fresh(r.observedAt,kind,now)!==null);
 return matches.length===1?matches[0]:null;
}
export function boardDisplay(rows,binding,now=Date.now(),page=0){
 const reading=selectReading(rows,binding,'dms',now);
 if(!reading||!reading.pages?.length)return {status:'unavailable',lines:[...unavailableBoard],observedAt:null,source:null};
 const i=Number.isInteger(page)&&page>=0?page%reading.pages.length:0;
 return {status:'source-message',lines:[...reading.pages[i]],observedAt:reading.observedAt,source:tripCheckSource,page:i,pages:reading.pages.length};
}
export function localTrafficReading(rows,binding,now=Date.now()){
 const r=selectReading(rows,binding,'detector',now);
 if(!r||!Number.isFinite(r.speedKph)||r.speedKph<0||r.speedKph>160)return null;
 // No inferred local density or free-flow baseline from a route travel time.
 return {...r,densityStatus:'not-estimated',segmentId:binding.worldId};
}
