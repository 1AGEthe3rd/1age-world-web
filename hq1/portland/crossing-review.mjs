import {corridor,geometry} from './mlk-max-pedestrian.mjs';
import {createSidewalkNetwork} from './sidewalk-network.mjs';
import {nearestFeature} from './mlk-max-approaches.mjs';
export const markingSource='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/201';
const styles=new Set(['CWP','CWC']);
const where="LineType = 3621 AND LineStyle IN ('CWP','CWC')";
async function query(fetchImpl,params){
 const url=new URL(markingSource+'/query');
 for(const [k,v] of Object.entries({where,geometry:corridor.join(','),geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'4326',...params}))url.searchParams.set(k,v);
 const r=await fetchImpl(url);if(!r.ok)throw Error('Crosswalk GIS HTTP '+r.status);const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;
}
export async function fetchCrosswalkMarkings({fetchImpl=globalThis.fetch}={}){
 const {count}=await query(fetchImpl,{returnCountOnly:'true',f:'json'});
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Invalid marking count');
 const records=[],unresolved=[],seen=new Set();
 for(let offset=0;offset<count;){
  const d=await query(fetchImpl,{outFields:'OBJECTID,LineType,LineStyle',returnGeometry:'true',outSR:'4326',f:'geojson',orderByFields:'OBJECTID ASC',resultOffset:String(offset),resultRecordCount:'200'});
  if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length)throw Error('Incomplete marking page');
  for(const f of d.features){const p=f.properties??{},id=p.OBJECTID??f.id;if(!Number.isInteger(id)||seen.has(id))throw Error('Duplicate or invalid source ID');seen.add(id);
   try{if(p.LineType!==3621||!styles.has(p.LineStyle))throw Error('Not a pedestrian crossing marking');records.push({id,style:p.LineStyle,...geometry(f.geometry,'line')});}
   catch(e){unresolved.push({id,reason:e.message});}}
  offset+=d.features.length;if(offset>count)throw Error('Source count changed');
 }
 if(!records.length)throw Error('No usable crosswalk markings');
 return {source:markingSource,count,records,unresolved,retrievedAt:new Date().toISOString()};
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function nearby(point,rows,radius){
 return rows.map(r=>({id:r.id,...nearestFeature(point,r)})).filter(q=>q.distanceMeters<=radius).sort((a,b)=>a.distanceMeters-b.distanceMeters||a.id-b.id);
}
export function crossingReview(data,inventory){
 if(data?.type!=='HQ1MLKMAXPedestrianReview'||data.version!==2||data.reviewOnly!==true||data.walkable!==false||inventory?.source!==markingSource||!inventory.records?.length)throw Error('Compatible v2 corridor and marking inventory required');
 const network=createSidewalkNetwork(data),ramps=data.layers.ramps.records,points=data.layers.crossings.records;
 const candidates=[],unresolved=[];
 for(const m of inventory.records){
  // Multi-part lines and curved paths remain visible but do not receive straight-span inference.
  if(m.paths.length!==1||m.paths[0].length!==2){unresolved.push({id:m.id,reason:'non-simple-marking'});continue;}
  const [a,b]=m.paths[0],length=distance(a,b);
  if(length<2||length>45){unresolved.push({id:m.id,reason:'span-outside-review-range'});continue;}
  const planning=nearby(midpoint(a,b),points,12);
  const ends=[a,b].map(p=>({point:p,sidewalkSeed:network.seedNear(p,3),ramps:nearby(p,ramps,6).slice(0,3)}));
  const reasons=[];
  if(!planning.length)reasons.push('no-nearby-planning-crossing');
  if(ends.some(e=>!e.sidewalkSeed))reasons.push('missing-sidewalk-endpoint');
  if(ends.some(e=>!e.ramps.length))reasons.push('missing-nearby-ramp');
  if(ends[0].ramps[0]&&ends[1].ramps[0]&&ends[0].ramps[0].id===ends[1].ramps[0].id)reasons.push('shared-ramp');
  if(ends.every(e=>e.sidewalkSeed)&&distance(ends[0].sidewalkSeed.point,ends[1].sidewalkSeed.point)<2)reasons.push('collapsed-endpoints');
  candidates.push({markingId:m.id,style:m.style,path:[a,b],lengthMeters:length,planningCrossings:planning.slice(0,3),ends,status:reasons.length?'incomplete-evidence':'geometry-review-candidate',reasons,enabled:false});
 }
 return {...data,version:3,crosswalkReview:{...inventory,candidates,unresolvedCandidates:unresolved,enabledCrossings:0},
 summary:{...data.summary,sourceCrosswalkMarkings:inventory.records.length,crossingSpanCandidates:candidates.length,crossingEvidenceCandidates:candidates.filter(c=>c.status==='geometry-review-candidate').length,crossingUnresolved:unresolved.length+candidates.filter(c=>c.status==='incomplete-evidence').length,enabledCrossings:0},
 limitations:[...data.limitations,'Painted line geometry is not a surveyed walking surface; proximity to ramps and planning points does not verify connectivity, grade, signal phase, legal access or absence of obstacles. All crossing candidates remain disabled.']};
}
