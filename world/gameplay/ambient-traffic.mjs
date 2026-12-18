// Local, illustrative vehicle agents. No real vehicle tracking, accounts, or player collisions.
import {trafficModel,createVehicleFactory} from './vehicle-models.mjs';
export const trafficModes=Object.freeze(['off','preview','live']);
export function trafficProfile(mode,reading){
 if(mode==='off')return {kind:'off',count:0,speed:0};
 // Travel time alone does not establish local vehicle density or speed.
 // Only use independently validated local segment speed and free-flow speed.
 if(mode==='live'){
  const s=reading?.speedKph,f=reading?.freeFlowKph;
  if(!Number.isFinite(s)||!Number.isFinite(f)||s<0||s>160||f<=0||f>160)return {kind:'unavailable',count:0,speed:0};
  const ratio=Math.min(1,s/f);
  return {kind:'estimated',count:ratio<.35?48:ratio<.7?30:12,speed:s/3.6};
 }
 return {kind:'preview',count:12,speed:20};
}
export function createTrafficFleet(length,lanes,maxCount=48){
 if(!Number.isFinite(length)||length<100||!lanes.length)throw new TypeError('Invalid traffic corridor');
 return Array.from({length:Math.min(48,maxCount)},(_,i)=>{
  const lane=lanes[i%lanes.length],slot=Math.floor(i/lanes.length),slots=Math.ceil(Math.min(48,maxCount)/lanes.length);
  return {lane:i%lanes.length,x:lane.x,direction:lane.direction,offset:(slot+.15+(i%lanes.length)*.07)*length/slots%length,visible:false};
 });
}
export function advanceTraffic(fleet,profile,length,dt){
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 for(let i=0;i<fleet.length;i++){
  const car=fleet[i];car.visible=i<profile.count;
  car.offset=(car.offset+step*profile.speed)%length;
  car.z=(car.offset-length/2)*car.direction;
 }
}
export function createAmbientTraffic(T,scene,{length,lanes,mode='preview'}){
 const fleet=createTrafficFleet(length,lanes),group=new T.Group();group.name='Ambient vehicle simulation';scene.add(group);
 const createVehicle=createVehicleFactory(T);
 const cars=fleet.map((agent,i)=>{
  const model=trafficModel(i);agent.modelId=model.id;
  const g=createVehicle(model,i);g.visible=false;group.add(g);return g;
 });
 let selected=trafficModes.includes(mode)?mode:'off';
 return {group,setMode(value){if(trafficModes.includes(value))selected=value;},tick(dt,reading=null){
  const profile=trafficProfile(selected,reading);advanceTraffic(fleet,profile,length,dt);
  for(let i=0;i<cars.length;i++){const a=fleet[i],g=cars[i];g.visible=a.visible;g.position.set(a.x,.03,a.z);g.rotation.y=a.direction===1?0:Math.PI;}
  return profile.kind;
 }};
}
