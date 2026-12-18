export const court=Object.freeze({halfX:14.325,halfZ:7.62});
export const entrance=Object.freeze({x:0,z:37});
export const interiorSpawn=Object.freeze({x:0,z:16,yaw:0,pitch:0});
export const exteriorSpawn=Object.freeze({x:0,z:48,yaw:0,pitch:0});
export const seats=Object.freeze([-10,-5,5,10].flatMap(x=>[-11.8,11.8].map(z=>Object.freeze({id:'lower-'+(x<0?'w':'e')+Math.abs(x)+'-'+(z<0?'n':'s'),x,z,yaw:Math.atan2(x,z)}))));
const within=(x,z,a,b)=>Math.abs(x)<=a&&Math.abs(z)<=b;
export function walkable(zone,x,z){
 if(![x,z].every(Number.isFinite))return false;
 if(zone==='outside')return Math.abs(x)<=30&&z>=37&&z<=56;
 if(zone!=='inside'||!within(x,z,20.5,17.5))return false;
 // Walking on the apron and court is permitted in this empty prototype;
 // tier seating, baskets and the occupied lower seat footprints are excluded.
 if(Math.abs(Math.abs(x)-14.7)<1.15&&Math.abs(z)<.65)return false;
 return !seats.some(s=>Math.abs(x-s.x)<.43&&Math.abs(z-s.z)<.43);
}
export function stepWalk(zone,p,dx,dz){
 if(![p.x,p.z,dx,dz].every(Number.isFinite))return {...p};
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));if(n>100)return {...p};
 let {x,z}=p;for(let i=0;i<n;i++){if(walkable(zone,x+dx/n,z))x+=dx/n;if(walkable(zone,x,z+dz/n))z+=dz/n;}return {...p,x,z};
}
export function nearEntrance(p){return Math.hypot(p.x-entrance.x,p.z-entrance.z)<4;}
export function nearSeat(p){return seats.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<1.8)||null;}
export function standPosition(s){return {x:s.x,z:s.z+Math.sign(s.z)*1.1,yaw:s.yaw,pitch:0};}
export function seatPose(s){return {x:s.x,z:s.z,yaw:s.yaw,pitch:.15};}
export function nearExit(p){return Math.hypot(p.x,p.z-16.5)<3;}
