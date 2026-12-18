import {roadStrip} from '../region-review/road-mesh.mjs';
// Provisional widths only when a source measurement is unavailable.
export function localRoadWidth(r){
 const width=typeof r.width==='string'&&/^\s*\d+(?:\.\d+)?\s*m?\s*$/.test(r.width)?parseFloat(r.width):NaN;
 if(width>=2&&width<=40)return {meters:width,basis:'mapped'};
 const lanes=Number(r.lanes);
 if(Number.isInteger(lanes)&&lanes>=1&&lanes<=10)return {meters:lanes*3.2,basis:'estimated from lanes'};
 return {meters:r.kind==='service'?3.8:r.kind==='living_street'?5:6.4,basis:'provisional'};
}
export function groundRoad(r){return (!r.bridge||r.bridge==='no')&&(!r.tunnel||r.tunnel==='no')&&(!r.layer||Number(r.layer)===0);}
export function buildLocalStreets(T,data){
 const group=new T.Group(),batches=new Map();
 function append(key,vertices,indices){
  if(!batches.has(key))batches.set(key,{vertices:[],indices:[]});
  const b=batches.get(key),offset=b.vertices.length/3;
  for(const v of vertices)b.vertices.push(v);for(const i of indices)b.indices.push(i+offset);
 }
 for(const r of data.localRoads||[]){
  if(!groundRoad(r)||!Array.isArray(r.points)||r.points.length<2||!r.points.every(p=>p.length===2&&p.every(Number.isFinite)))continue;
  const w=localRoadWidth(r).meters,s=roadStrip(r.points,w,0,.03);append('street',s.vertices,s.indices);
 }
 for(const p of data.parking||[]){
  if(!Array.isArray(p.ring)||p.ring.length<4||!p.ring.every(v=>v.length===2&&v.every(Number.isFinite)))continue;
  const s=new T.Shape();p.ring.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
  const g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);g.translate(0,.012,0);
  const a=g.getAttribute('position');append('parking',a.array,g.index?g.index.array:Array.from({length:a.count},(_,i)=>i));g.dispose();
 }
 for(const [kind,b] of batches){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.vertices,3));g.setIndex(b.indices);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:kind==='parking'?'#777c7c':'#50565b',roughness:.96,side:T.DoubleSide}));m.name=kind;group.add(m);
 }
 return group;
}
