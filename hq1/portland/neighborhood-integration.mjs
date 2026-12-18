import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {origin,pilot} from './residential-geography.mjs';
const o=lonLatToUtm10N(...origin);
const projectedCorners=[[pilot.xmin,pilot.ymin],[pilot.xmin,pilot.ymax],[pilot.xmax,pilot.ymin],[pilot.xmax,pilot.ymax]].map(p=>{const v=lonLatToUtm10N(...p);return [v.x-o.x,-(v.y-o.y)]});
export const bounds=Object.freeze({minX:Math.min(...projectedCorners.map(p=>p[0])),maxX:Math.max(...projectedCorners.map(p=>p[0])),minZ:Math.min(...projectedCorners.map(p=>p[1])),maxZ:Math.max(...projectedCorners.map(p=>p[1]))});
const sameOrigin=v=>Array.isArray(v)&&v.length===2&&v.every((n,i)=>n===origin[i]);
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
function overlaps(points){
 if(!points.length||!points.every(point))throw Error('Invalid metric geometry');
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const [x,z] of points){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
 return minX<=bounds.maxX&&maxX>=bounds.minX&&minZ<=bounds.maxZ&&maxZ>=bounds.minZ;
}
export function combineNeighborhood(buildings,roads){
 if(buildings?.type!=='HQ1ResidentialGeography'||buildings.version!==1||buildings.reviewOnly!==true||buildings.projection!=='EPSG:32610'||!sameOrigin(buildings.origin)||!Array.isArray(buildings.buildings)||!buildings.buildings.length)throw Error('Nonempty compatible Residential 002 bundle required');
 if(roads?.type!=='HQ1StreetscapePreview'||roads.version!==1||roads.reviewOnly!==true||roads.drivable!==false||roads.metricCrs!=='EPSG:32610'||!sameOrigin(roads.originLonLat)||!Array.isArray(roads.roads)||!Array.isArray(roads.referenceLines)||!Array.isArray(roads.sidewalkRings)||!Array.isArray(roads.ramps))throw Error('Compatible Road Network 002 bundle required');
 if(!Array.isArray(roads.originUtm)||roads.originUtm.length!==2||!roads.originUtm.every(Number.isFinite)||Math.hypot(roads.originUtm[0]-o.x,roads.originUtm[1]-o.y)>.01)throw Error('Road projected origin mismatch');
 const selectedRoads=roads.roads.map(r=>({...r,strips:r.strips.filter(s=>{
  if(!Array.isArray(s.positions)||s.positions.length!==12||!s.positions.every(Number.isFinite)||!Array.isArray(s.indices)||s.indices.length!==6||!s.indices.every(i=>Number.isInteger(i)&&i>=0&&i<4))throw Error('Invalid strip');
  return overlaps([0,3,6,9].map(i=>[s.positions[i],s.positions[i+2]]));
 })})).filter(r=>r.strips.length);
 const referenceLines=roads.referenceLines.map(r=>({...r,paths:r.paths.filter(overlaps)})).filter(r=>r.paths.length);
 const sidewalkRings=roads.sidewalkRings.map(r=>({...r,polygons:r.polygons.filter(p=>overlaps(p.flat()))})).filter(r=>r.polygons.length);
 const ramps=roads.ramps.filter(r=>overlaps([r.point]));
 const selectedBuildings=buildings.buildings.filter(b=>overlaps(b.polygons.flat(2)));
 if(!selectedBuildings.length||!referenceLines.some(r=>r.layer==='streetSurface'))throw Error('No overlapping building and road source geometry in pilot');
 return {type:'HQ1NeighborhoodReview',version:1,reviewOnly:true,drivable:false,origin:[...origin],projection:'EPSG:32610',bounds:{...bounds},buildings:selectedBuildings,roads:selectedRoads,referenceLines,sidewalkRings,ramps,summary:{buildings:selectedBuildings.length,unknownStatus:selectedBuildings.filter(b=>b.status!=='source-existing-or-under-construction').length,withSourceHeight:selectedBuildings.filter(b=>b.heightMeters!==null).length,roadSections:selectedRoads.length,roadStrips:selectedRoads.reduce((n,r)=>n+r.strips.length,0),referenceFeatures:referenceLines.length,sidewalkFeatures:sidewalkRings.length,ramps:ramps.length},limitations:['Bounding-box intersection selection; crossing features are not clipped','Flat datum only; no geographic terrain or grade-separated roads','Unverified building status is not proof of existence','No collision, legal traffic network or legacy HQ1 placement']};
}
