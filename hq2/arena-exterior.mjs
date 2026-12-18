// Original arena exterior for the existing schematic Gallery Place block.
// Retain the established footprint, street arrivals and separate arena interior.
// All facade dimensions and materials are provisional, not a survey.
import {arenaX,arenaZ,arenaFootprint,tileKey} from './downtown-geography.mjs';
export const arenaExterior=Object.freeze({id:'dc0001-preview-arena',tile:tileKey(arenaX,arenaZ),left:arenaFootprint[0],right:arenaFootprint[2],top:arenaFootprint[1],bottom:arenaFootprint[3],height:25.5});
export function arenaExteriorBlocks(x,z){
 const a=arenaExterior;
 return x>=a.left&&x<=a.right&&z>=a.top&&z<=a.bottom;
}
export function arenaExteriorTile(data){
 if(!data.dc.buildings.some(([id])=>id===arenaExterior.id))return data;
 return {...data,dc:{...data.dc,buildings:data.dc.buildings.filter(([id])=>id!==arenaExterior.id)}};
}
export function createArenaExterior(THREE){
 const a=arenaExterior,g=new THREE.Group();
 g.name='Capital One Arena · schematic exterior';
 g.position.set((a.left+a.right)/2,0,(a.top+a.bottom)/2);
 const paint=(color)=>new THREE.MeshLambertMaterial({color});
 const stone=paint('#b0a89b'),concrete=paint('#d1c9bc'),dark=paint('#454b50'),
 glass=paint('#38535f'),reflection=paint('#849aa3'),metal=paint('#85888b'),roof=paint('#696e71');
 const box=(w,h,d,x,y,z,mat)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);g.add(m);return m;
 };
 // Wide, low event hall and roof parapet instead of generic office windows.
 box(94,21.8,92,0,10.9,0,stone);
 box(95,1.6,93,0,22.6,0,concrete);
 box(93,.7,91,0,23.75,0,roof);
 box(75,1.4,73,0,24.45,0,metal);
 // Glass entrance bands on south (F Street) and west (7th Street).
 box(90,5.6,.35,0,3.4,46.1,dark);
 box(91,5.6,.35,0,3.4,-46.1,dark);
 box(.35,5.6,88,-47.1,3.4,0,dark);
 box(.35,5.6,88,47.1,3.4,0,dark);
 for(const s of [-1,1]){
  for(let i=-10;i<=10;i++){
   const x=i*4;
   box(3.7,4.7,.12,x,3.3,s*46.35,glass);
   box(3.7,.18,.14,x,5.25,s*46.43,reflection);
   box(.25,5,.16,x-1.85,3.3,s*46.43,metal);
   box(.12,4.7,3.7,s*47.35,3.3,x,glass);
   box(.14,.18,3.7,s*47.43,5.25,x,reflection);
   box(.16,5,.25,s*47.43,3.3,x-1.85,metal);
  }
  // Broad upper architectural bands and vertical stone pilasters.
  box(90,2.1,.3,0,8.1,s*46.15,concrete);
  box(.3,2.1,88,s*47.15,8.1,0,concrete);
  box(90,.45,.3,0,18.7,s*46.15,metal);
  box(.3,.45,88,s*47.15,18.7,0,metal);
  for(let i=-4;i<=4;i++){
   box(.8,11.1,.28,i*10,13.6,s*46.25,concrete);
   box(.28,11.1,.8,s*47.25,13.6,i*10,concrete);
  }
 }
 // Main F Street entrance canopy fits entirely inside the reserved footprint.
 box(32,.55,1.6,-23,5.95,46.1,metal);
 box(29,.35,1.5,-23,5.6,46.1,dark);
 return g;
}
