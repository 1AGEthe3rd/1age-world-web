import {fetchLayer,sources,corridor} from './mlk-max-pedestrian.mjs';
import {origin} from './residential-geography.mjs';
export const sceneRadius=180;
const stationSpecs=Object.freeze({
 prescott:{name:'N Prescott St',streetToken:'PRESCOTT',reference:'Shipbuilding and rainwater landscaping; review real platform, stormwater garden and shelter separately.',source:'https://trimet.org/publicart/yellowline.htm',art:'Prowform / Propform — reference only'},
 killingsworth:{name:'N Killingsworth St',streetToken:'KILLINGSWORTH',reference:'Multicultural platform design; review real shelters, storefronts, guardrails and crossings separately.',source:'https://trimet.org/publicart/yellowline.htm',art:'Cultural Polyrhythms — reference only'}
});
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function nearestOnSegment(p,a,b){
 if(![p,a,b].every(validPoint))throw Error('Invalid metric point');
 const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
 const t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len)):0;
 const point=[a[0]+t*dx,a[1]+t*dz];return {point,distanceMeters:dist(p,point)};
}
function insideRing(p,ring){
 let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside;
}
export function nearestFeature(p,r){
 if(r.point)return {point:r.point,distanceMeters:dist(p,r.point)};
 let best=null;
 if(r.polygons)for(const poly of r.polygons){
  if(insideRing(p,poly[0])&&!poly.slice(1).some(ring=>insideRing(p,ring)))return {point:[...p],distanceMeters:0};
 }
 const paths=r.paths??r.polygons?.flat()??[];
 for(const path of paths)for(let i=1;i<path.length;i++){
  const q=nearestOnSegment(p,path[i-1],path[i]);if(!best||q.distanceMeters<best.distanceMeters)best=q;
 }
 if(!best)throw Error('Missing geometry');return best;
}
function nearestRecords(p,rows,radius,max=Infinity){
 return rows.map(r=>({id:r.id,...nearestFeature(p,r)})).filter(q=>q.distanceMeters<=radius).sort((a,b)=>a.distanceMeters-b.distanceMeters||a.id-b.id).slice(0,max);
}
function streetWords(s){return String(s??'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim().split(/ +/);}
function mlkStreet(s){const a=streetWords(s);return a.includes('MLK')||(a.includes('KING')&&(a.includes('MARTIN')||a.includes('M')||a.includes('LUTHER')));}
function bbox(rows){
 const pts=rows.flatMap(r=>r.point?[r.point]:r.paths?r.paths.flat():r.polygons.flat(2));if(!pts.length)return null;
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(const [x,z] of pts){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
 return {minX,minZ,maxX,maxZ};
}
function boundsIntersect(a,b){return a&&b&&a.minX<=b.maxX&&a.maxX>=b.minX&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ;}
export function stationApproaches(data,crossings,trees){
 if(data?.type!=='HQ1MLKMAXPedestrianReview'||data.version!==1||data.reviewOnly!==true||data.walkable!==false||data.projection!=='EPSG:32610'||!Array.isArray(data.origin)||data.origin.length!==2||!data.origin.every((x,i)=>x===origin[i])||!Array.isArray(data.corridor)||data.corridor.length!==4||!data.corridor.every((x,i)=>x===corridor[i]))throw Error('Compatible corridor v1 required');
 if(crossings?.source!==sources.crossings.url||trees?.source!==sources.trees.url||!crossings.records?.length||!trees.records?.length)throw Error('Nonempty official crossing and tree inventories required');
 const layers={...data.layers,crossings,trees}, keys=['buildings','sidewalks','ramps','pedestrian','crossings','trees'];
 for(const k of keys)if(!Array.isArray(layers[k]?.records)||!layers[k].records.length)throw Error('Missing layer '+k);
 if(!Array.isArray(data.stations)||data.stations.length!==4||new Set(data.stations.map(s=>s.id)).size!==4)throw Error('Expected four directional stops');
 const mlk=layers.pedestrian.records.filter(r=>mlkStreet(r.street));
 const scenes=[];
 for(const [id,spec] of Object.entries(stationSpecs)){
  const stops=data.stations.filter(s=>s.station===id);if(stops.length!==2||stops.some(s=>!validPoint(s.point)))throw Error('Invalid station pair '+id);
  const center=[(stops[0].point[0]+stops[1].point[0])/2,(stops[0].point[1]+stops[1].point[1])/2];
  const area={minX:center[0]-sceneRadius,minZ:center[1]-sceneRadius,maxX:center[0]+sceneRadius,maxZ:center[1]+sceneRadius};
  const nearby={};for(const k of keys)nearby[k]=layers[k].records.filter(r=>boundsIntersect(area,bbox([r]))).map(r=>r.id);
  const named=layers.pedestrian.records.filter(r=>streetWords(r.street).includes(spec.streetToken));
  // This is a named-street source inventory, not a route. Do not join paths or fill crossings.
  const approachIds=named.map(r=>r.id);
  const stopEvidence=stops.map(s=>({stopId:s.id,sidewalks:nearestRecords(s.point,layers.sidewalks.records,60,4),ramps:nearestRecords(s.point,layers.ramps.records,60,6),crossings:nearestRecords(s.point,layers.crossings.records,80,6),accessStatus:'requires-platform-and-crossing-review'}));
  scenes.push({id,...spec,center,area,nearby,approachIds,mlkReferenceIds:mlk.map(r=>r.id),stopEvidence,geometryStatus:'source-context-only',walkingStatus:'not-established',platformGeometry:null});
 }
 return {...data,version:2,layers,scenes,summary:{...data.summary,markedCrossings:crossings.records.length,streetTrees:trees.records.length,stationSceneryAreas:scenes.length,approachRecords:scenes.reduce((n,s)=>n+s.approachIds.length,0),mlkReferenceRecords:mlk.length},limitations:[...data.limitations,'180 m station context uses a square bounds intersection, not a surveyed station boundary','Named planning lines and nearest sidewalk/ramp/crossing distances are evidence only; no route connectivity, safe crossing or platform entrance inferred','Marked crossing points do not give crossing spans or signal states','Inventory tree locations are source references, size unknown; no private household data or copied artwork']};
}
export async function enrichStationApproaches(data,options={}){
 const crossings=await fetchLayer('crossings',options),trees=await fetchLayer('trees',options);
 return stationApproaches(data,crossings,trees);
}
