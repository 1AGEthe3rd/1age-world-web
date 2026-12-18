import {fetchNativeCollection} from '../roads/portland/native-arcgis.mjs';
import {highwayExtent} from '../roads/portland/highway-review.mjs';
import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
export const signalSource='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/54/query';
const o=lonLatToUtm10N(...origin);
export function normalizeSignalInventory(c){
 if(c?.metadata?.complete!==true||!Array.isArray(c.features)||!c.features.length)throw Error('Complete signal inventory required');
 const records=[],unresolved=[],seen=new Set();
 for(const f of c.features){
  const p=f.properties??{},id=p.OBJECTID,point=f.geometry?.coordinates;
  if(!Number.isInteger(id)||seen.has(id)||f.geometry?.type!=='Point'||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error('Invalid signal source geometry');seen.add(id);
  if(point[0]<highwayExtent.xmin||point[0]>highwayExtent.xmax||point[1]<highwayExtent.ymin||point[1]>highwayExtent.ymax){unresolved.push({id,reason:'outside-review-extent'});continue;}
  const u=lonLatToUtm10N(...point);
  // Inventory includes fire and pedestrian signals; do not classify them all as traffic heads.
  records.push({id,assetId:p.AssetID??null,signalType:p.SignalType??null,actuation:p.Actuation??null,point:[u.x-o.x,-(u.y-o.y)],coordinates:point,fixtureStatus:'unverified',phaseStatus:'not-connected',controlEnabled:false});
 }
 if(!records.length)throw Error('No signal records in extent');
 return {type:'HQ1SignalInventoryReview',version:1,reviewOnly:true,projection:'EPSG:32610',origin:[...origin],source:signalSource,retrievedAt:new Date().toISOString(),records,unresolved,summary:{signals:records.length,outsideExtent:unresolved.length,sourceCount:c.features.length,controlledIntersections:0},limitations:['Signal asset location is not a surveyed head or pole position','Signal type retained as raw source code; no inferred traffic movement, stop line, live timing or equipment orientation','Do not add a traffic fixture solely because a road intersection exists']};
}
export async function fetchSignalInventory(options={}){
 return normalizeSignalInventory(await fetchNativeCollection({url:signalSource,fields:['OBJECTID','AssetID','SignalType','Actuation'],where:'1=1',envelope:highwayExtent,kind:'point',pageSize:150,maxCount:10000,...options}));
}
