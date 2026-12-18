// Render existing OCTO surface polygons, not inferred sidewalk footprints.
// Source extraction combines Sidewalk and Stairs. No surveyed curb/step heights.
import {segmentDistance} from '../world/gameplay/road-geometry.mjs';
export const sidewalkHeight=.063,crossingHeight=.084;
const roadKinds=new Set(['primary','secondary','tertiary','residential','unclassified','living_street','service']);
export function inRing(x,z,ring){
 let hit=false;for(let i=1,j=0;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;
}
export function surfaceContains(rings,x,z){return inRing(x,z,rings[0])&&!rings.slice(1).some(r=>inRing(x,z,r));}
function bounded(rings,kind){
 const r=rings[0];return {rings,kind,l:Math.min(...r.map(p=>p[0])),r:Math.max(...r.map(p=>p[0])),t:Math.min(...r.map(p=>p[1])),b:Math.max(...r.map(p=>p[1]))};
}
function contains(p,x,z){return x>=p.l&&x<=p.r&&z>=p.t&&z<=p.b&&surfaceContains(p.rings,x,z);}
export function buildPedestrianSurfaces(data){
 const polys=(data.dc?.surfaces||[]).filter(([kind,rings])=>['sidewalk','crosswalk'].includes(kind)&&rings?.[0]?.length>=4).map(([kind,rings])=>bounded(rings,kind));
 return {polys,height(x,z){
  let h=0;for(const p of polys)if(contains(p,x,z))h=Math.max(h,p.kind==='crosswalk'?crossingHeight:sidewalkHeight);return h;
 },kind(x,z){return polys.some(p=>p.kind==='crosswalk'&&contains(p,x,z))?'crosswalk':polys.some(p=>p.kind==='sidewalk'&&contains(p,x,z))?'sidewalk':null;}};
}
function tileSeam(a,b,key,axis=320){
 if(!key)return false;const [x,z]=key.split('_').map(Number),limits=[[0,x*axis],[0,(x+1)*axis],[1,z*axis],[1,(z+1)*axis]];
 return limits.some(([i,v])=>Math.abs(a[i]-v)<.025&&Math.abs(b[i]-v)<.025);
}
// Only a low edge face on portions of the source sidewalk boundary near a mapped
// road edge. It is an illustrative finish; the source has no individual curb survey.
export function curbEdges(data,key,axis=320){
 const ped=buildPedestrianSurfaces(data),crossings=ped.polys.filter(p=>p.kind==='crosswalk'),sidewalks=ped.polys.filter(p=>p.kind==='sidewalk'),roads=[];
 for(const [kind,width,bridge,points] of data.osm?.roads||[]){if(!roadKinds.has(kind)||bridge||!Number.isFinite(width)||width<=0)continue;
  for(let i=1;i<points.length;i++)roads.push({a:points[i-1],b:points[i],half:width/2});
 }
 const edges=[];
 for(const poly of sidewalks){const ring=poly.rings[0];
  for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.15||tileSeam(a,b,key,axis))continue;
   const n=Math.ceil(len/1.5),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   for(let j=0;j<n;j++){
    const p=at(j/n),q=at((j+1)/n),m=at((j+.5)/n);
    const nearRoad=roads.some(r=>Math.abs(segmentDistance(...m,r.a,r.b)-r.half)<1.3);
    if(!nearRoad||crossings.some(c=>[p,m,q].some(v=>contains(c,...v))))continue;
    // Skip shared polygon boundaries, rather than drawing a seam as a curb.
    const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),nrm=[-dz/l*.08,dx/l*.08];
    const one=[m[0]+nrm[0],m[1]+nrm[1]],two=[m[0]-nrm[0],m[1]-nrm[1]];
    if(sidewalks.some(s=>contains(s,...one))&&sidewalks.some(s=>contains(s,...two)))continue;
    edges.push([p,q]);
   }
  }
 }
 return edges;
}
