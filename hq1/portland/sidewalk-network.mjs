// Flat, source-polygon review locomotion. Does not infer pedestrian access or bridge gaps.
const EPS=1e-7,cell=32;
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p.every(n=>Math.abs(n)<=15000);
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function box(ring){let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(const [x,z] of ring){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}return [x0,z0,x1,z1];}
function onEdge(p,a,b){
 const d=sub(b,a),q=sub(p,a),len=Math.hypot(...d);
 return len<EPS?Math.hypot(...q)<EPS:Math.abs(cross(d,q))<=EPS*len&&q[0]*d[0]+q[1]*d[1]>=-EPS&&q[0]*d[0]+q[1]*d[1]<=len*len+EPS;
}
function ringState(p,ring){
 let inside=false;for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if(onEdge(p,a,b))return 0;
 if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}
 return inside?1:-1;
}
export function polygonContains(p,poly){
 return ringState(p,poly[0])>=0&&!poly.slice(1).some(r=>ringState(p,r)>=0);
}
function checkedPolygon(poly){
 if(!Array.isArray(poly)||!poly.length)throw Error('Missing polygon');
 for(const ring of poly){
  if(!Array.isArray(ring)||ring.length<4||!ring.every(valid)||Math.hypot(...sub(ring[0],ring.at(-1)))>EPS)throw Error('Invalid closed ring');
  let area=0;for(let i=1;i<ring.length;i++)area+=cross(sub(ring[i-1],ring[0]),sub(ring[i],ring[0]));
  if(Math.abs(area)<EPS)throw Error('Degenerate ring');
 }return poly;
}
function index(rows){
 const buckets=new Map(),polys=[];
 for(const r of rows)for(const poly of r.polygons){
  checkedPolygon(poly);const b=box(poly[0]),i=polys.length;polys.push({poly,b,id:r.id});
  const x0=Math.floor(b[0]/cell),x1=Math.floor(b[2]/cell),z0=Math.floor(b[1]/cell),z1=Math.floor(b[3]/cell);
  if((x1-x0+1)*(z1-z0+1)>20000)throw Error('Excessive polygon bounds');
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x+','+z;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}
 }
 return {polys,buckets};
}
function candidates(idx,a,b=a){
 const out=new Set();
 for(let x=Math.floor(Math.min(a[0],b[0])/cell);x<=Math.floor(Math.max(a[0],b[0])/cell);x++)
 for(let z=Math.floor(Math.min(a[1],b[1])/cell);z<=Math.floor(Math.max(a[1],b[1])/cell);z++)
 for(const i of idx.buckets.get(x+','+z)??[])out.add(i);
 return [...out].map(i=>idx.polys[i]);
}
// Split the requested segment at all ring intersections, including collinear endpoints.
// Every interval and boundary must remain on mapped sidewalk and outside buildings.
function cuts(a,b,entries){
 const d=sub(b,a),len=d[0]*d[0]+d[1]*d[1],ts=[0,1];if(len<EPS*EPS)return ts;
 for(const {poly} of entries)for(const ring of poly)for(let i=1;i<ring.length;i++){
  const q=ring[i-1],e=sub(ring[i],q),delta=sub(q,a),det=cross(d,e);
  if(Math.abs(det)>EPS*EPS){
   const t=cross(delta,e)/det,u=cross(delta,d)/det;
   if(t>=0&&t<=1&&u>=-EPS&&u<=1+EPS)ts.push(t);
  }else if(Math.abs(cross(delta,d))<=EPS*Math.sqrt(len)){
   for(const p of [q,ring[i]]){const v=sub(p,a),t=(v[0]*d[0]+v[1]*d[1])/len;if(t>=0&&t<=1)ts.push(t);}
  }
 }
 return [...new Set(ts)].sort((x,y)=>x-y);
}
export function createSidewalkNetwork(bundle){
 if(bundle?.type!=='HQ1MLKMAXPedestrianReview'||![1,2,3].includes(bundle.version)||bundle.reviewOnly!==true||bundle.walkable!==false||bundle.projection!=='EPSG:32610')throw Error('Compatible source review bundle required');
 const sidewalks=bundle.layers?.sidewalks?.records,buildings=bundle.layers?.buildings?.records;
 if(!Array.isArray(sidewalks)||!sidewalks.length||sidewalks.length>20000||!Array.isArray(buildings)||!buildings.length||buildings.length>20000)throw Error('Missing or excessive source geometry');
 const surface=index(sidewalks),blocked=index(buildings);
 const allowed=(p,s,b)=>s.some(r=>polygonContains(p,r.poly))&&!b.some(r=>polygonContains(p,r.poly));
 function contains(p){return valid(p)&&allowed(p,candidates(surface,p),candidates(blocked,p));}
 function segmentAllowed(a,b){
  if(!valid(a)||!valid(b)||Math.hypot(...sub(b,a))>5)return false;
  const s=candidates(surface,a,b),obstacles=candidates(blocked,a,b);
  const ts=cuts(a,b,[...s,...obstacles]);
  for(let i=0;i<ts.length;i++){
   if(!allowed(lerp(a,b,ts[i]),s,obstacles))return false;
   if(i&&!allowed(lerp(a,b,(ts[i-1]+ts[i])/2),s,obstacles))return false;
  }return true;
 }
 function step(p,dx,dz){
  if(!contains(p)||!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)>1)return {point:p,moved:false};
  const next=[p[0]+dx,p[1]+dz];
  return segmentAllowed(p,next)?{point:next,moved:true}:{point:p,moved:false};
 }
 // A review-only seed search; no entrance, crossing or actual route is established.
 function seedNear(anchor,radius=30){
  if(!valid(anchor)||!Number.isFinite(radius)||radius<0||radius>60)throw Error('Invalid review seed search');
  let best=null;
  for(let x=-radius;x<=radius;x+=.75)for(let z=-radius;z<=radius;z+=.75){
   const d=Math.hypot(x,z);if(d>radius||best&&d>=best.distanceMeters)continue;
   const p=[anchor[0]+x,anchor[1]+z];
   if(contains(p))best={point:p,distanceMeters:d,status:'review-only-seed'};
  }return best;
 }
 return {contains,segmentAllowed,step,seedNear,summary:{sidewalkRecords:sidewalks.length,buildingBlockerRecords:buildings.length,sidewalkPolygons:surface.polys.length,buildingPolygons:blocked.polys.length,reviewOnly:true,verifiedCrossings:0}};
}
