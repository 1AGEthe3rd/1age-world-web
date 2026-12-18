import {fetchNativeCollection} from '../roads/portland/native-arcgis.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {origin} from './residential-geography.mjs';
import {reviewExtent} from './signal-sites.mjs';
export const stopBarSource='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/201/query';
const styles=new Set(['SBN','SBS','SBW']);
const o=lonLatToUtm10N(...origin);
const project=p=>{const v=lonLatToUtm10N(...p);return [v.x-o.x,-(v.y-o.y)];};
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
function segmentDistance(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz,t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len)):0;
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}
export async function fetchStopBars(options={}){
 return fetchNativeCollection({url:stopBarSource,where:"LineType = 3622 AND LineStyle IN ('SBN','SBS','SBW')",fields:['OBJECTID','LineType','LineStyle'],envelope:reviewExtent,kind:'line',maxCount:20000,pageSize:150,...options});
}
export function addStopBarEvidence(review,collection){
 if(review?.type!=='HQ1SignalSiteReview'||review.version!==1||review.reviewOnly!==true||review.drivable!==false||!Array.isArray(review.sites)||collection?.metadata?.complete!==true||!Array.isArray(collection.features)||!collection.features.length)throw Error('Complete signal and marking reviews required');
 const bars=[],unresolved=[],seen=new Set(),bySite=new Map(review.sites.map(s=>[s.id,[]]));
 for(const f of collection.features){
  const p=f.properties??{},id=p.OBJECTID;
  if(!Number.isInteger(id)||seen.has(id))throw Error('Duplicate or invalid marking ID');seen.add(id);
  if(p.LineType!==3622||!styles.has(p.LineStyle))throw Error('Unexpected stop bar type');
  const lines=f.geometry?.type==='LineString'?[f.geometry.coordinates]:f.geometry?.type==='MultiLineString'?f.geometry.coordinates:null;
  if(!Array.isArray(lines)||!lines.length||lines.some(l=>!Array.isArray(l)||l.length<2||!l.every(valid)))throw Error('Invalid stop bar geometry');
  const paths=lines.map(l=>l.map(project)),near=[];
  for(const s of review.sites){
   if(!valid(s.nodePoint)||s.controlEnabled!==false)throw Error('Invalid or active geographic site');
   let d=Infinity;for(const path of paths)for(let i=1;i<path.length;i++)d=Math.min(d,segmentDistance(s.nodePoint,path[i-1],path[i]));
   if(d<=35)near.push({id:s.id,distanceMeters:d});
  }
  if(near.length!==1){unresolved.push({id,reason:near.length?'multiple-nearby-sites':'no-nearby-site'});continue;}
  const {id:siteId,distanceMeters}=near[0];
  const bar={id,style:p.LineStyle,paths,siteId,distanceMeters,status:'proximity-review-only',approachId:null,controlEnabled:false};
  bars.push(bar);bySite.get(siteId).push(id);
 }
 const sites=review.sites.map(s=>({...s,stopBarIds:bySite.get(s.id),stopLineStatus:'approach-unverified'}));
 return {...review,sites,stopBarEvidence:{source:stopBarSource,sourceCount:collection.features.length,bars,unresolved},summary:{...review.summary,sourceStopBars:collection.features.length,nearbyStopBars:bars.length,sitesWithStopBarEvidence:sites.filter(s=>s.stopBarIds.length).length,stopBarsUnresolved:unresolved.length,controlledIntersections:0},limitations:[...review.limitations,'Solid stop-bar inventory association uses unique site proximity within 35 m (review tolerance), not lane assignment, approach orientation, actual controller permission or playable movement.']};
}
