import {nextWiperMode} from './windshield-model.mjs';
import {cityCinematicTarget,smoothValue} from './cinematic-camera.mjs';
const clamp=(v,min=-1,max=1)=>Math.max(min,Math.min(max,v));
export function drivingInput(keys,controls,pedals,pad,wet=false){
  return {steer:clamp(controls.move.x+(pedals.right||0)-(pedals.left||0)+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))),
    gas:Math.max(pedals.gas,Number(keys.has('KeyW')||keys.has('ArrowUp')),pad?.buttons[7]?.value||0),
    brake:Math.max(pedals.brake,Number(keys.has('KeyS')||keys.has('ArrowDown')),pad?.buttons[6]?.value||0),wet};
}
// Trigger-style automatic direction: brake until stopped, then reverse while held.
export function automaticDrive(car,input){
 const gas=input.gas,brake=input.brake,speed=car.speed;
 if(gas>0&&brake>0)return {...input,gas:0,brake:Math.max(gas,brake)};
 if(gas>0){
  if(speed<-.15)return {...input,gas:0,brake:gas};
  car.reverse=false;return {...input,brake:0};
 }
 if(brake>0){
  if(speed>.15)return {...input,gas:0};
  car.reverse=true;return {...input,gas:brake,brake:0};
 }
 return input;
}
export function driveToggle(car,code){
  if(code==='KeyT')car.wiperMode=nextWiperMode(car.wiperMode);
  if(code==='KeyR'&&Math.abs(car.speed)<.15)car.reverse=!car.reverse;
  if(code==='KeyH')car.lights=!car.lights;
  if(code==='KeyQ'||code==='KeyC'){const side=code==='KeyQ'?-1:1;car.signal=car.signal===side?0:side;}
}
export function dragDriveLook(look,dx,dy){look.yaw=clamp(look.yaw-dx*.004,-Math.PI,Math.PI);look.pitch=clamp(look.pitch-dy*.004,-.45,.45);look.manual=1.5;}
// Conservative horizontal blocker probe; full 3D camera-volume collision is a later step.
export function constrainChase(car,target,clear){
 if(typeof clear!=='function')return target;
 const dx=target.x-car.x,dz=target.z-car.z,len=Math.hypot(dx,dz);
 if(len<.001)return target;
 let limit=1;
 for(let d=.35;d<=len;d+=.25){
  const t=d/len,x=car.x+dx*t,z=car.z+dz*t;
  if(!clear(x,z)||!clear(x+.20,z)||!clear(x-.20,z)||!clear(x,z+.20)||!clear(x,z-.20)){limit=Math.max(0,(d-.40)/len);break;}
 }
 return {...target,x:car.x+dx*limit,z:car.z+dz*limit};
}
export function driveCamera(camera,car,view,look,controls,dt,{clear=null,reducedMotion=false,accelerating=false}={}){
  const exterior=view===0||view===3;
  look.yaw=clamp(look.yaw-controls.look.x*dt*1.65,exterior?-Math.PI:-1.25,exterior?Math.PI:1.25);
  look.pitch=clamp(look.pitch-controls.look.y*dt*1.1,-.45,.45);
  if(Math.abs(controls.look.x)+Math.abs(controls.look.y)>.05)look.manual=1.5;
  look.manual=Math.max(0,(look.manual||0)-dt);
  if(exterior&&!look.manual){look.yaw*=Math.exp(-2.2*dt);look.pitch*=Math.exp(-2.2*dt);}
  const h=car.heading+look.yaw;
  if(exterior){
    const distance=6.3+Math.min(1.4,Math.abs(car.speed||0)*.1);
    const cinema=view===3&&!reducedMotion;
    const stopped=cinema&&!accelerating&&!look.manual&&Math.abs(car.speed||0)<.25;
    look.stopBlend=cinema&&!look.manual?smoothValue(look.stopBlend||0,stopped?1:0,dt,stopped?2.4:12):0;
    const target=cinema?cityCinematicTarget(car,look,look.stopBlend):{x:car.x+Math.sin(h)*distance,y:3.5+look.pitch*3,z:car.z+Math.cos(h)*distance};
    const previous=cinema&&look.manual?null:look.chase;
    const a=1-Math.exp(-9*Math.max(0,dt));
    const next=previous&&Math.hypot(previous.x-target.x,previous.z-target.z)<15?{x:previous.x+(target.x-previous.x)*a,y:previous.y+(target.y-previous.y)*a,z:previous.z+(target.z-previous.z)*a}:target;
    const safe=constrainChase(car,next,clear);look.chase=safe;camera.position.set(safe.x,safe.y,safe.z);
    camera.lookAt(car.x,1.05,car.z);
  }else{
    look.chase=null;
    const spec=car.camera||{};
    const x=view===2?(spec.cockpitX??.48)*(car.driverSide??1):0,z=view===2?(spec.cockpitZ??-.88):(spec.bonnetZ??-2.16),y=view===2?(spec.cockpitY??1.65):(spec.bonnetY??1.52);
    const c=Math.cos(car.heading),s=Math.sin(car.heading);
    camera.position.set(car.x+x*c+z*s,y,car.z-x*s+z*c);
    camera.lookAt(camera.position.x-Math.sin(h)*10,y+Math.tan(look.pitch)*10,camera.position.z-Math.cos(h)*10);
  }
}
export function controllerDriveCodes(edges){
  return edges.includes(8)||edges.includes(10)||edges.includes(11)?['KeyV']:[];
}
