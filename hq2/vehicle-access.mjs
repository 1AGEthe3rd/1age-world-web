// Shared car geometry, local Washington pedestrian access checks.
// No new vehicle physics or city coordinates.
import {occupiedVehicle} from '../world/gameplay/road-geometry.mjs';
export function accessPoint(car,side,lateral,forward=.85){
 const c=Math.cos(car.heading),s=Math.sin(car.heading);
 return {x:car.x+side*lateral*c-forward*s,z:car.z-side*lateral*s-forward*c};
}
function clearRadius(point,clear,radius=.25){
 return [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].every(([dx,dz])=>clear(point.x+dx,point.z+dz));
}
export function pedestrianApproach(car,from,clear){
 if(Math.hypot(from.x-car.x,from.z-car.z)>=3.5||occupiedVehicle(car,from.x,from.z))return null;
 const candidates=[-1,1].map(side=>({side,...accessPoint(car,side,1.45)}))
  .sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));
 for(const point of candidates){
  if(!clearRadius(point,clear))continue;
  const distance=Math.hypot(point.x-from.x,point.z-from.z),steps=Math.max(1,Math.ceil(distance/.18));
  let valid=true;
  for(let i=0;i<=steps;i++){
   const p={x:from.x+(point.x-from.x)*i/steps,z:from.z+(point.z-from.z)*i/steps};
   if(occupiedVehicle(car,p.x,p.z)||!clearRadius(p,clear)){valid=false;break;}
  }
  if(valid)return point;
 }
 return null;
}
export function pedestrianExit(car,clear){
 const driver=car.driverSide===1?1:-1;
 for(const side of [driver,-driver]){
  const door=accessPoint(car,side,1.30,0);
  const point=accessPoint(car,side,1.75,0);
  if([door,accessPoint(car,side,1.53,0),point].every(p=>!occupiedVehicle(car,p.x,p.z)&&clearRadius(p,clear)))return point;
 }
 return null;
}
export function shouldPrepareVehicle(player,spawn,range=45){
 return Math.hypot(player.x-spawn.x,player.z-spawn.z)<=range;
}
