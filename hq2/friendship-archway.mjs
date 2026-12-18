// Original simplified exterior; dimensions from public DC historic context.
// Local placement follows the existing schematic H Street, not a survey.
import {archX,hStreet,tileKey} from './downtown-geography.mjs';
export const friendshipArch=Object.freeze({tile:tileKey(archX,hStreet),x:archX,z:hStreet,width:22.86,height:14.33,postOffset:9.5,baseWidth:1.5});
export function friendshipArchBlocks(x,z){
 const a=friendshipArch,half=a.baseWidth/2+.25;
 return Math.abs(x-a.x)<=half&&[-1,1].some(s=>Math.abs(z-a.z-s*a.postOffset)<=half);
}
export function createFriendshipArch(THREE){
 const a=friendshipArch,g=new THREE.Group();
 g.name='Friendship Archway · early exterior';g.position.set(a.x,0,a.z);g.rotation.y=-Math.PI/2;
 const paint=(color,extra={})=>new THREE.MeshLambertMaterial({color,...extra});
 const stone=paint('#aaa6a0'),red=paint('#a52d27'),dark=paint('#792921'),teal=paint('#245e68'),blue=paint('#254c78'),gold=paint('#cf9b39'),roofMat=paint('#c2912c',{side:THREE.DoubleSide});
 const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);};
 const roof=(x,y,w,d,rise)=>{
  const v=[],ix=[],n=8;
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
   const u=i/n*2-1,t=j/n*2-1;
   v.push(x+u*w/2,y+rise*Math.pow(1-Math.abs(t),1.35)+.25*Math.pow(Math.abs(u),4)*Math.pow(Math.abs(t),2),t*d/2);
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=i*(n+1)+j;ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo,roofMat));
  box(w*.91,.17,.35,x,y+rise+.03,0,gold);
  box(w,.15,.17,x,y+.03,-d/2,gold);box(w,.15,.17,x,y+.03,d/2,gold);
 };
 for(const s of [-1,1]){
  const x=s*a.postOffset;
  box(a.baseWidth,.65,a.baseWidth,x,.325,0,stone);box(1.05,.22,1.05,x,.76,0,dark);
  box(.82,7.2,.82,x,4.46,0,red);box(1.2,.36,1.2,x,8.15,0,teal);
 }
 box(20.1,.65,1.1,0,8.55,0,dark);box(20.1,.46,1.25,0,9.08,0,teal);
 for(let i=-9;i<=9;i++)box(.21,.65,1.32,i,9.64,0,i%2?gold:blue);
 for(const s of [-1,1]){const x=s*8;box(6.1,.5,1.65,x,10.2,0,red);roof(x,10.45,6.86,3.1,1.1);}
 box(11.6,.65,1.9,0,10.45,0,teal);roof(0,10.8,12.7,3.65,1.1);
 box(7.9,.55,1.3,0,12.1,0,red);roof(0,12.4,9.4,2.9,.85);
 box(4.4,.32,1.05,0,13.45,0,teal);roof(0,13.65,5.6,2.2,.54);
 return g;
}
