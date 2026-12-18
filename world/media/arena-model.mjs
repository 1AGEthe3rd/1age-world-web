// Original compact review geometry, not surveyed venue dimensions or real seats.
export const plazaSpawn=Object.freeze({x:0,z:31,yaw:0});
export const hallSpawn=Object.freeze({x:0,z:16.5,yaw:0});
export const seats=Object.freeze([-1,1].flatMap(side=>[-9,-5,0,5,9].map((z,i)=>Object.freeze({id:(side<0?'L':'R')+(i+1),x:side*17.1,z,y:1.25,yaw:side*Math.PI/2}))));
export function walkable(zone,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(zone==='plaza')return Math.abs(x)<24&&z>22.5&&z<39;
 if(zone!=='hall')return false;
 // Keep the floor, lower seating risers and upper stands outside the public walking surface.
 return Math.abs(x)<19.2&&Math.abs(z)<17.7&&!(Math.abs(x)<11.7&&Math.abs(z)<12.4)&&
  !(Math.abs(x)>11.9&&Math.abs(x)<16.25&&Math.abs(z)<11.3)&&
  !seats.some(s=>Math.abs(x-s.x)<.65&&Math.abs(z-s.z)<.68);
}
export function nearEntrance(x,z){return walkable('plaza',x,z)&&Math.abs(x)<3.8&&z<26.5;}
export function nearExit(x,z){return walkable('hall',x,z)&&Math.abs(x)<3.8&&z>14.7;}
export function nearbySeat(x,z){
 if(!walkable('hall',x,z))return null;
 return seats.map(s=>({s,d:Math.hypot(x-s.x,z-s.z)})).filter(v=>v.d<1.8).sort((a,b)=>a.d-b.d)[0]?.s||null;
}
export function createArenaSession(){
 let zone='plaza',pose={...plazaSpawn},street=null,standing=null,seat=null;
 const move=(x,z)=>{if(seat||!walkable(zone,x,z))return false;pose={...pose,x,z};return true;};
 return {get zone(){return zone},get pose(){return {...pose}},get seat(){return seat},move,
  look(yaw){if(Number.isFinite(yaw))pose.yaw=yaw;},
  enter(){if(zone!=='plaza'||!nearEntrance(pose.x,pose.z))return false;street={...pose};zone='hall';pose={...hallSpawn};return true;},
  leave(){if(zone!=='hall'||seat||!nearExit(pose.x,pose.z))return false;zone='plaza';pose={...street};return true;},
  sit(){if(zone!=='hall'||seat)return false;const next=nearbySeat(pose.x,pose.z);if(!next)return false;standing={...pose};seat=next;pose={x:next.x,z:next.z,yaw:next.yaw};return true;},
  stand(){if(!seat)return false;seat=null;pose={...standing};standing=null;return true;}
 };
}
