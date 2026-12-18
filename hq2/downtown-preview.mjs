// Early downtown layout aligned to two mapped landmarks, not surveyed GIS footprints.
import {downtownCrosswalks} from './downtown-streetscape.mjs';
import {downtownBounds,downtownArrivals,seventh,sixth,hStreet,fStreet,arenaX,arenaZ,arenaFootprint,tileKey} from './downtown-geography.mjs';
export {downtownBounds,downtownArrivals};
const [L,T,R,B]=downtownBounds;
export const downtownTiles=Object.freeze(Array.from({length:Math.floor((R-1)/320)-Math.floor(L/320)+1},(_,i)=>Math.floor(L/320)+i).flatMap(x=>Array.from({length:Math.floor((B-1)/320)-Math.floor(T/320)+1},(_,i)=>x+'_'+(Math.floor(T/320)+i))));
export const downtownSigns=Object.freeze([
 {text:'GALLERY PLACE · METRO',destinationId:'gallery-place-green',arrival:downtownArrivals.station,face:[seventh+14,hStreet+15]},
 {text:'CAPITAL ONE ARENA',destinationId:'capital-one-arena',arrival:downtownArrivals.arena,face:[arenaX-39,arenaFootprint[3]]}
]);
const rect=(l,t,r,b)=>[[[l,t],[r,t],[r,b],[l,b],[l,t]]];
const serviceZ=arenaFootprint[1]-9,gStreet=arenaZ-16;
const roads=[
 ['7th Street NW','secondary',12,[seventh,T],[seventh,B]],
 ['6th Street NW','secondary',12,[sixth,T],[sixth,B]],
 ['5th Street NW','secondary',10,[R-8,T],[R-8,B]],
 ['H Street NW','secondary',12,[L,hStreet],[R,hStreet]],
 ['F Street NW','secondary',12,[L,fStreet],[R,fStreet]],
 ['Gallery Place Way','service',7,[seventh,serviceZ],[sixth,serviceZ]],
 ['G Street NW (west)','residential',8,[L,gStreet],[seventh,gStreet]]
];
export const streetNames=Object.freeze(roads.map(r=>r[0]));
const buildings=[
 ['dc0001-preview-arena',...arenaFootprint],
 ['dc0002-preview-gallery-block',seventh+18,hStreet+15,sixth-13,serviceZ-8],
 ['dc0003-preview-west-north',L+11,hStreet+13,seventh-14,gStreet-12],
 ['dc0004-preview-west-south',L+11,gStreet+12,seventh-14,fStreet-13],
 ['dc0005-preview-east',sixth+13,hStreet+13,R-20,fStreet-13],
 ['dc0006-preview-south-west',L+11,fStreet+13,seventh-14,B-12],
 ['dc0007-preview-south-east',seventh+13,fStreet+13,sixth-13,B-12]
];
export function inDowntown(x,z){return x>=L&&x<=R&&z>=T&&z<=B;}
export function downtownTile(key){
 if(!downtownTiles.includes(key))return null;
 const [col,row]=key.split('_').map(Number),l=Math.max(col*320,L),r=Math.min((col+1)*320,R),t=Math.max(row*320,T),b=Math.min((row+1)*320,B);
 const tile={previewGround:{left:l,right:r,top:t,bottom:b},dc:{buildings:[],surfaces:[]},osm:{roads:[],props:[],parks:[]}};
 const clipped=(kind,a,c,d,e)=>{const x=Math.max(l,a),z=Math.max(t,c),u=Math.min(r,d),v=Math.min(b,e);if(u>x&&v>z)tile.dc.surfaces.push([kind,rect(x,z,u,v)]);};
 for(const [,kind,width,a,end] of roads){
  let p,q;
  if(a[0]===end[0]){if(a[0]<l||a[0]>=r||end[1]<=t||a[1]>=b)continue;p=[a[0],Math.max(t,a[1])];q=[a[0],Math.min(b,end[1])];}
  else{if(a[1]<t||a[1]>=b||end[0]<=l||a[0]>=r)continue;p=[Math.max(l,a[0]),a[1]];q=[Math.min(r,end[0]),a[1]];}
  tile.osm.roads.push([kind,width,false,[p,q]]);
  const gap=width/2+.65,outer=gap+2.4;
  for(const side of [-1,1]){
   if(p[0]===q[0])clipped('sidewalk',Math.min(p[0]+side*gap,p[0]+side*outer),p[1],Math.max(p[0]+side*gap,p[0]+side*outer),q[1]);
   else clipped('sidewalk',p[0],Math.min(p[1]+side*gap,p[1]+side*outer),q[0],Math.max(p[1]+side*gap,p[1]+side*outer));
  }
 }
 for(const walk of downtownCrosswalks)clipped('crosswalk',...walk);
 for(const [id,left,top,right,bottom] of buildings)if(tileKey((left+right)/2,(top+bottom)/2)===key)tile.dc.buildings.push([id,rect(left,top,right,bottom)]);
 // Estimated signal fixtures intentionally omitted; import actual mapped signal nodes before adding them.
 return tile;
}
