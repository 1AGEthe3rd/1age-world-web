import {mlkBusinesses} from './mlk-directory.mjs';
import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
const o=lonLatToUtm10N(...origin);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function project(p){const q=lonLatToUtm10N(...p);return [q.x-o.x,-(q.y-o.y)];}
const sameOrigin=a=>Array.isArray(a)&&a.length===2&&a.every((v,i)=>v===origin[i]);
export function associateVenues(buildings,records=mlkBusinesses){
 const byId=new Map();for(const b of buildings){if(!byId.has(b.id))byId.set(b.id,[]);byId.get(b.id).push(b);}
 const venues=[],unresolved=[];
 for(const p of records){
  const reason=p.footprintStatus!=='building-footprint-correlated'||!p.buildingId||!Array.isArray(p.coordinates)?'correlation-not-established':null;
  if(reason){unresolved.push({id:p.id,reason});continue;}
  const candidates=byId.get(p.buildingId)??[];
  if(candidates.length!==1){unresolved.push({id:p.id,reason:candidates.length?'ambiguous-building-id':'footprint-not-in-review-area'});continue;}
  const b=candidates[0],addressPoint=project(p.coordinates),points=b.polygons.flat(2);
  if(!points.length||!points.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))throw Error('Invalid building polygon');
  // Focus is the footprint bounds center, not a verified entrance or a tenant centroid.
  const xs=points.map(q=>q[0]),zs=points.map(q=>q[1]);
  const focus=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2];
  venues.push({id:p.id,name:p.name,buildingId:b.id,addressPoint,focus,buildingStatus:b.status,association:'existing-city-gis-correlation-exact-building-id',access:'review-only',arrival:null});
 }
 return {venues,unresolved};
}
function stripPoints(s){const p=s.positions;return [0,3,6,9].map(i=>[p[i],p[i+2]]);}
function segment(s){const p=stripPoints(s),a=mid(p[0],p[1]),b=mid(p[2],p[3]);return {p,a,b,length:dist(a,b),startWidth:dist(p[0],p[1]),endWidth:dist(p[2],p[3])};}
// Fill the outside wedge of consecutive, same-source flat strips only. No inter-road junction inference.
export function sameSourceJoinPatches(roads){
 const patches=[];
 for(const road of roads){
  const segments=road.strips.map(segment);
  for(let i=0;i<segments.length;i++){
   const a=segments[i],matches=segments.map((b,j)=>({b,j})).filter(({b,j})=>j!==i&&dist(a.b,b.a)<=.02);
   if(matches.length!==1||a.length<.1)continue;
   const {b,j}=matches[0];
   if(b.length<.1||Math.abs(a.endWidth-b.startWidth)>.02||segments.filter((q,k)=>k!==j&&dist(q.b,b.a)<=.02).length!==1)continue;
   const u=[(a.b[0]-a.a[0])/a.length,(a.b[1]-a.a[1])/a.length],v=[(b.b[0]-b.a[0])/b.length,(b.b[1]-b.a[1])/b.length];
   const dot=u[0]*v[0]+u[1]*v[1],cross=u[0]*v[1]-u[1]*v[0];
   if(dot<.25||Math.abs(cross)<.001)continue;
   const center=mid(a.b,b.a),edgeA=a.p[cross>0?3:2],edgeB=b.p[cross>0?1:0];
   const area=(edgeA[0]-center[0])*(edgeB[1]-center[1])-(edgeA[1]-center[1])*(edgeB[0]-center[0]);
   if(Math.abs(area)<.001)continue;
   patches.push({sourceId:road.sourceId,stripIndices:[i,j],positions:[...center.slice(0,1),0,center[1],edgeA[0],0,edgeA[1],edgeB[0],0,edgeB[1]],indices:area<0?[0,1,2]:[0,2,1],basis:'same-source-outside-bevel-preview'});
  }
 }
 return patches;
}
// Coincident source endpoints are review leads, not proof of a junction, grade or routing.
export function endpointCandidates(referenceLines,tolerance=.10){
 const ends=[];for(const r of referenceLines.filter(r=>r.layer==='streetSurface'))for(const [i,path] of r.paths.entries())if(path.length>=2)ends.push({sourceId:r.sourceId,pathIndex:i,endpoint:'start',point:path[0]},{sourceId:r.sourceId,pathIndex:i,endpoint:'end',point:path.at(-1)});
 const candidates=[];for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++){
  const a=ends[i],b=ends[j];if(a.sourceId===b.sourceId||dist(a.point,b.point)>tolerance)continue;
  candidates.push({point:mid(a.point,b.point),sources:[a,b],status:'geometric-endpoint-candidate-grade-unverified'});
 }
 return candidates;
}
export function enrichNeighborhood(data){
 if(data?.type!=='HQ1NeighborhoodReview'||data.version!==1||data.reviewOnly!==true||data.drivable!==false||data.projection!=='EPSG:32610'||!sameOrigin(data.origin)||!data.buildings?.length)throw Error('Compatible nonempty review bundle required');
 const linked=associateVenues(data.buildings),joinPatches=sameSourceJoinPatches(data.roads),junctionCandidates=endpointCandidates(data.referenceLines);
 return {...data,version:2,venues:linked.venues,venueUnresolved:linked.unresolved,joinPatches,junctionCandidates,summary:{...data.summary,namedVenueMatches:linked.venues.length,unresolvedVenueRecords:linked.unresolved.length,sameSourceJoinPatches:joinPatches.length,endpointPairCandidates:junctionCandidates.length},limitations:[...data.limitations,'Venue association is a historical GIS correlation to a building, not verified current tenant, entrance or access','Same-source bevel patches are flat review geometry only','Coincident endpoint candidates do not establish grade or legal intersections']};
}
