// Conservative source reconciliation for public military installation points.
// It surfaces possible cross-source duplicates; it never merges or deletes records automatically.
const norm=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function distanceKm(a,b){
 const rad=n=>n*Math.PI/180,[lon1,lat1]=a,[lon2,lat2]=b,dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
 const h=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
function validPoint(p){return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=-180&&p[0]<=180&&p[1]>=-90&&p[1]<=90;}
export const MILITARY_SOURCE_COVERAGE=Object.freeze({
 global:{status:'partial',note:'No complete worldwide public inventory has been established; country-by-country source reconciliation remains in progress.'},
 countries:Object.freeze({
  'United States':{status:'partial',sources:['USDOT BTS / DoD NTAD FY2024-derived public point layer','DoD MIRTA public point layer'],note:'Both source publishers state their datasets are not comprehensive; MIRTA source-vintage metadata is internally inconsistent.'}
 }),
 statuses:Object.freeze(['not-assessed','partial','verified-complete'])
});
export function getMilitaryCountryCoverage(country){
 const key=norm(country),entry=Object.entries(MILITARY_SOURCE_COVERAGE.countries).find(([name])=>norm(name)===key);
 return entry?{country:entry[0],...entry[1]}:{country:String(country||''),status:'not-assessed',sources:[],note:'No country-specific source coverage assessment has been completed.'};
}
export function findMilitaryDuplicateCandidates(records,{maxDistanceKm=1}={}){
 if(!Array.isArray(records)||!Number.isFinite(maxDistanceKm)||maxDistanceKm<=0||maxDistanceKm>10)throw new RangeError('records must be an array and maxDistanceKm must be greater than 0 and at most 10');
 const candidates=[];
 for(let i=0;i<records.length;i++){
  const a=records[i];if(!a||!validPoint(a.point))continue;
  for(let j=i+1;j<records.length;j++){
   const b=records[j];if(!b||!validPoint(b.point)||a.id===b.id)continue;
   if(norm(a.country)!==norm(b.country)||norm(a.name)!==norm(b.name))continue;
   const km=distanceKm(a.point,b.point);if(km>maxDistanceKm)continue;
   const sourceA=String(a.source?.name||''),sourceB=String(b.source?.name||'');
   if(!sourceA||!sourceB||sourceA===sourceB)continue;
   candidates.push({recordIds:[String(a.id),String(b.id)],name:String(a.name),country:String(a.country),distanceKm:Number(km.toFixed(3)),sources:[sourceA,sourceB],status:'review-required'});
  }
 }
 return candidates;
}
