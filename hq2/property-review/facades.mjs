import {buildingHeight} from './buildings.mjs';
// Original schematic exterior treatment, not surveyed windows, doors or storefronts.
// Unknown building use remains unknown and receives no invented detail.
export function facadePanels(b){
 if(!['residential','commercial'].includes(b.use))return [];
 const ring=b.rings?.[0];if(!Array.isArray(ring)||ring.length<4||!ring.every(p=>p.length===2&&p.every(Number.isFinite)))return [];
 const h=buildingHeight(b).meters,levels=Number(b.levels),floors=Math.min(12,Number.isInteger(levels)&&levels>0?levels:Math.max(1,Math.floor(h/3.2))),floorH=h/floors;
 const panels=[];
 for(let i=1;i<ring.length;i++){
  const [x,z]=ring[i-1],[xx,zz]=ring[i],dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);if(len<2.4)continue;
  const columns=Math.min(16,Math.max(1,Math.floor(len/(b.use==='commercial'?4:2.8))));
  for(let row=0;row<floors;row++)for(let col=0;col<columns;col++){
   const t=(col+.5)/columns;
   // Thin double-sided detail overlay centered on the wall; not an entrance or window survey.
   panels.push({x:x+dx*t,z:z+dz*t,y:(row+.5)*floorH,w:Math.min(len/columns*.56,b.use==='commercial'?2.4:1.15),h:Math.min(floorH*.48,1.7),yaw:-Math.atan2(dz,dx),style:b.use});
  }
 }
 return panels;
}
export function buildFacadeDetails(T,buildings){
 const group=new T.Group(),geometry=new T.BoxGeometry(1,1,.045),dummy=new T.Object3D();
 const all=buildings.flatMap(facadePanels);
 for(const style of ['residential','commercial']){
  const rows=all.filter(r=>r.style===style);if(!rows.length)continue;
  const material=new T.MeshStandardMaterial({color:style==='commercial'?'#496578':'#59636c',roughness:.42,metalness:.12});
  const mesh=new T.InstancedMesh(geometry,material,rows.length);
  rows.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,p.h,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.userData={style,detailStatus:'provisional architectural treatment'};group.add(mesh);
 }
 return group;
}
