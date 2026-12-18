// Approximate central Mall landscape in HQ2's existing coordinate frame.
// Public NPS landscape reference, not a survey or complete monument reconstruction.
// https://www.nps.gov/nama/learn/management/turf-management-guide-chapter-1-section-1.htm
import {outsidePool,addPoolSurfaces,poolContains} from './reflecting-pool.mjs';
import {anchorPoint} from './geographic-anchors.mjs';
const [wx,wz]=anchorPoint('washington-monument'),[lx,lz]=anchorPoint('lincoln-memorial');
export const mallBounds=Object.freeze([-5420,-2630,-2050,-2340]);
export const mallTiles=Object.freeze(Array.from({length:Math.floor((mallBounds[2]-1)/320)-Math.floor(mallBounds[0]/320)+1},(_,i)=>Math.floor(mallBounds[0]/320)+i).flatMap(x=>Array.from({length:Math.floor((mallBounds[3]-1)/320)-Math.floor(mallBounds[1]/320)+1},(_,i)=>x+'_'+(Math.floor(mallBounds[1]/320)+i))));
export const mallArrival=Object.freeze([-3035,-2473]);
export const mallLookAt=Object.freeze([-4044,-2455]);
const rect=(l,t,r,b)=>[[[l,t],[r,t],[r,b],[l,b],[l,t]]];
export const mallPaths=Object.freeze([
 ...[-2550,-2473,-2390,-2360].map(z=>Object.freeze([mallBounds[0],z-2.8,mallBounds[2],z+2.8])),
 ...Array.from({length:13},(_,i)=>mallBounds[0]+80+i*250).map(x=>Object.freeze([x-2.8,mallBounds[1],x+2.8,mallBounds[3]]))
]);
export const mallTrees=Object.freeze(Array.from({length:Math.floor((mallBounds[2]-mallBounds[0]-40)/40)},(_,i)=>mallBounds[0]+20+i*40)
 .flatMap(x=>[-2520,-2507,-2372,-2350].map(z=>[x,z]))
 .filter(([x,z])=>!mallPaths.some(([l,t,r,b])=>x>=l-3&&x<=r+3&&z>=t-3&&z<=b+3))
 .filter(([x,z])=>!poolContains(x,z,-3)&&Math.hypot(x-wx,z-wz)>35&&Math.hypot(x-lx,z-lz)>45)
 .map(Object.freeze));
export function inMall(x,z){const [l,t,r,b]=mallBounds;return x>=l&&x<=r&&z>=t&&z<=b;}
export function mallTile(key){
 if(!mallTiles.includes(key))return null;
 const [column,row]=key.split('_').map(Number);
 const [left,top,right,bottom]=mallBounds,l=Math.max(left,column*320),r=Math.min(right,(column+1)*320),t=Math.max(top,row*320),b=Math.min(bottom,(row+1)*320);
 const tile={previewGround:{left:l,right:r,top:t,bottom:b},dc:{buildings:[],surfaces:[]},osm:{roads:[],props:[],parks:[rect(l,t,r,b)]}};
 for(const [a,c,d,e] of mallPaths.flatMap(outsidePool)){
  const x0=Math.max(l,a),x1=Math.min(r,d);
  const z0=Math.max(t,c),z1=Math.min(b,e);
  if(x1>x0&&z1>z0)tile.dc.surfaces.push(['walkway',rect(x0,z0,x1,z1)]);
 }
 addPoolSurfaces(tile);
 for(const [x,z] of mallTrees)if(x>=l&&x<r&&z>=t&&z<b)tile.osm.props.push(['tree',x,z]);
 return tile;
}
export function mallTreeBlocks(x,z){
 return mallTrees.some(([a,b])=>(x-a)**2+(z-b)**2<.55**2);
}
