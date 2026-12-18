import {createWorldVehicle} from '../world/gameplay/vehicle.mjs';
import {createDrivePad} from '../world/gameplay/drive-pad.mjs';
import {createDriveAudio} from '../world/gameplay/drive-audio.mjs';
import {drivingInput,driveToggle,driveCamera,controllerDriveCodes,dragDriveLook} from '../world/gameplay/driving-session.mjs';
import {vehicleFootprint,occupiedVehicle,roadContains} from '../world/gameplay/road-geometry.mjs';
import {pedestrianApproach,pedestrianExit} from './vehicle-access.mjs';

// Actual mapped secondary-road segment near the HQ2 gateway. Demo placement only.
// No claim that a real car, parking space, or rental business exists here.
export const gatewayDemo={id:'hq2-world-demo-001',style:'sedan-001',reference:'1AGE Sedan 001',rightHandDrive:false,
  x:8.4,z:-18.0,heading:-Math.atan2(7.19,17.95),color:'#536b7a'};
export function fitsCityRoad(x,z,h,segments,clear){
  return vehicleFootprint(x,z,h,(px,pz)=>clear(px,pz)&&roadContains(segments,px,pz));
}
export function createDCDriver({scene,camera,clear,walkClear=clear,fitsRoad,onEnter=()=>{},onExit,reducedMotion=false}){
  const p=gatewayDemo;
  const vehicle=createWorldVehicle(scene,p.x,p.z,p.heading,p.color,p,fitsRoad),car=vehicle.car;
  const audio=createDriveAudio(),look={yaw:0,pitch:0};
  let entered=false,driving=false,near=false,view=0;
  const views=['chase','bonnet','cockpit','cinematic'];
  function nearDoor(){return Boolean(pedestrianApproach(car,camera.position,walkClear));}
  function toggle(code){
    if(!driving)return;
    if(code==='KeyV'){view=(view+1)%views.length;look.yaw=look.pitch=0;look.chase=null;look.manual=look.stopBlend=0;vehicle.setCockpit(view===2);}
    if(code==='KeyM')audio.toggle();
    driveToggle(car,code);
  }
  function activate(){
    if(document.querySelector('dialog[open]'))return false;
    if(!driving){
      if(!nearDoor())return false;
      driving=true;entered=true;view=0;look.yaw=look.pitch=0;look.chase=null;look.manual=0;vehicle.stop();ui.reset();onEnter();return true;
    }
    if(Math.abs(car.speed)>.15)return true;
    const point=pedestrianExit(car,walkClear);
    if(point){
      driving=false;vehicle.setCockpit(false);vehicle.stop();car.signal=0;audio.silence();ui.reset();
      camera.position.set(point.x,1.68,point.z);onExit(car.heading);
    }
    return true;
  }
  const ui=createDrivePad(activate,toggle);
  function pause(){ui.reset();vehicle.stop();audio.silence();}
  function suspend(){pause();driving=false;near=false;vehicle.setCockpit(false);ui.render(false,'',car,views[view],audio.enabled);}
  for(const name of ['blur','orientationchange','gamepaddisconnected','pagehide'])addEventListener(name,pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  addEventListener('pagehide',e=>{if(!e.persisted)audio.dispose();});
  return {
    activate,toggle,suspend,pause,dragLook(dx,dy){if(driving)dragDriveLook(look,dx,dy);},get driving(){return driving},get cockpit(){return driving&&view===2},get position(){return {x:car.x,z:car.z}},get mapPose(){return {x:car.x,z:car.z,heading:car.heading,forward:'negative-z'}},
    clearWalk(x,z){return !occupiedVehicle(car,x,z);},
    frame(dt,keys,controls,pad,edges,seconds,wet,enabled,transitioning=false){
      if(!enabled){pause();ui.render(false,'',car,views[view],audio.enabled);
        // Position the selected view under the entry veil, without advancing the vehicle.
        if(driving&&transitioning){driveCamera(camera,vehicle.pose,view,look,{look:{x:0,y:0}},dt,{clear,reducedMotion,accelerating:true});return true;}
        return false;}
      near=!driving&&nearDoor();
      if(driving&&!entered&&edges.includes(3))activate();
      entered=false;
      if(driving)for(const code of controllerDriveCodes(edges))toggle(code);
      const input=driving&&document.hasFocus()&&!document.hidden?drivingInput(keys,controls,ui.pedals,pad,wet):{gas:0,brake:0,steer:0,wet};
      vehicle.update(dt,input,seconds,[]);
      audio.frame(driving&&!document.hidden&&document.hasFocus(),car.speed,input.gas,wet,view===2);
      ui.render(driving,near?'vehicle':'',car,views[view],audio.enabled,p.reference);
      if(driving)driveCamera(camera,vehicle.pose,view,look,controls,dt,{clear,reducedMotion,accelerating:input.gas>.03||input.brake>.03||Math.abs(input.steer)>.05});
      return driving;
    }
  };
}
