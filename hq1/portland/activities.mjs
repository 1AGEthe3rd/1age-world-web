import {createSceneTransition} from '../../world/gameplay/cinematic-camera.mjs';
import {createVan} from './van.mjs';
import {playCabinet} from './arcade.mjs';
import {createDrivePad} from './drive-pad.mjs';
import {demoFleet,nearestAccessibleVehicle,vehicleWalkable} from './demo-fleet.mjs';
import {drivingInput,driveToggle,driveCamera,dragDriveLook,controllerDriveCodes} from '../../world/gameplay/driving-session.mjs';
import {createDriveAudio} from './drive-audio.mjs';

export function createActivities(scene,camera,clear,{cinematic=false}={}) {
  const fleet=[createVan(scene,4.3,84,0,'#48756c'),createVan(scene,-4.3,78,Math.PI,'#905d46'),
    ...demoFleet.map(p=>createVan(scene,p.x,p.z,p.heading,p.color,p))];
  let selected=fleet[0],car=selected.car;
  let driving=false,near='',lastExitYaw=null,view=0,releaseGate=false;
  const look={yaw:0,pitch:0};
  const views=['chase','bonnet','cockpit','cinematic'];
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),transition=createSceneTransition();
  const overlay=document.createElement('div');
  overlay.setAttribute('aria-hidden','true');
  overlay.dataset.hq1VehicleTransition='';
  overlay.style.cssText='position:fixed;inset:0;background:#10191e;opacity:0;pointer-events:none;z-index:1000';
  overlay.hidden=true;document.body.append(overlay);
  const neutral={look:{x:0,y:0}};
  const audio=createDriveAudio();
  const ui=createDrivePad(activate,toggle),pedals=ui.pedals;
  function resetLook(){Object.assign(look,{yaw:0,pitch:0,manual:0,chase:null,stopBlend:0});}
  function cameraMode(){
    view=(view+1)%views.length;resetLook();
    selected.setCockpit(view===2);
  }
  function swap(action){
    // Ordinary play retains immediate vehicle entry/exit; cinema opt-in or selected
    // cinematic view uses the same shared scene-transition controller as HQ2.
    if(motion.matches||!(cinematic||view===3)){action();return;}
    if(transition.start(()=>{action();ui.reset();releaseGate=true;})){
      ui.reset();audio.silence();overlay.hidden=false;
    }
  }
  function exitPoint(){
    for(const side of [1,-1]){
      const x=car.x+side*1.65*Math.cos(car.heading),z=car.z-side*1.65*Math.sin(car.heading);
      if(clear(x,z)&&vehicleWalkable(fleet,x,z))return {x,z};
    }
    return null;
  }
  function activate(){
    if(transition.active||releaseGate||document.querySelector('dialog[open]'))return;
    if(driving){
      if(Math.abs(car.speed)>.15||!exitPoint())return;
      swap(()=>{
        const p=exitPoint();if(!p||Math.abs(car.speed)>.15)return;
        driving=false;selected.stop?.();car.speed=0;car.reverse=false;car.signal=0;selected.setCockpit(false);
        audio.silence();camera.position.set(p.x,1.75,p.z);camera.rotation.set(0,car.heading,0,'YXZ');
        lastExitYaw=car.heading;ui.reset();resetLook();
      });
    }else if(near==='van'){
      const target=nearestAccessibleVehicle(fleet,camera.position.x,camera.position.z,clear);
      if(!target)return;
      swap(()=>{
        if(nearestAccessibleVehicle(fleet,camera.position.x,camera.position.z,clear)!==target)return;
        selected=target;car=target.car;driving=true;selected.stop?.();car.speed=0;view=0;resetLook();ui.reset();
        // Set the new view before the reveal, never after it.
        placeCamera(0,neutral,true);
      });
    }
    else if(near==='game')playCabinet();
  }
  function toggle(code){
    if(!driving||transition.active||releaseGate)return;
    if(code==='KeyV')cameraMode();
    if(code==='KeyM')audio.toggle();
    driveToggle(car,code);
  }
  function reset(){
    ui.reset();audio.silence();if(driving)car.speed=0;
    if(transition.active){transition.cancel();overlay.hidden=true;overlay.style.opacity='0';}
    releaseGate=false;
  }
  for(const event of ['blur','orientationchange','gamepaddisconnected','pagehide'])addEventListener(event,reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  motion.addEventListener?.('change',()=>{
    if(motion.matches&&transition.active){transition.cancel();overlay.hidden=true;overlay.style.opacity='0';releaseGate=true;}
    resetLook();
  });
  addEventListener('pagehide',event=>{if(!event.persisted)audio.dispose();});
  function placeCamera(dt,controls,accelerating=false){
    // The shared city camera uses the same local -Z forward convention as HQ1.
    driveCamera(camera,car,view,look,controls,dt,{clear:(view===0||view===3)?(x,z)=>clear(x,z)&&vehicleWalkable(fleet.filter(v=>v!==selected),x,z):null,reducedMotion:motion.matches,accelerating});
  }
  function updateUI(){ui.render(driving,near,car,views[view],audio.enabled,selected.profile?.reference);}
  return {
    manualCameraLook(dx,dy){if(!driving)return false;if(!transition.active&&!releaseGate)dragDriveLook(look,dx,dy);return true;},
    interact(){if(transition.active||releaseGate)return true;if(driving||near){activate();return true;}return false;},
    toggle,
    isCockpit(){return driving&&view===2;},
    mapVehiclePose(){return driving?{x:car.x,z:car.z,heading:car.heading}:null;},
    clearWalk(x,z){return vehicleWalkable(fleet,x,z);},
    takeExitYaw(){const value=lastExitYaw;lastExitYaw=null;return value;},
    frame(dt,keys,controls,pad,edges,seconds,wet=false){
      if(document.querySelector('dialog[open]')){audio.silence();return true;}
      if(transition.active){
        // Freeze propulsion and walking during the short transition; keep the
        // selected camera positioned before revealing the new perspective.
        const opacity=transition.tick(dt);
        overlay.style.opacity=String(opacity);overlay.hidden=!transition.active;
        if(driving)placeCamera(dt,neutral,true);
        updateUI();return true;
      }
      if(releaseGate){
        const input=drivingInput(keys,controls,pedals,pad,wet);
        const held=keys.size>0||Math.abs(input.steer)>.05||input.gas>.03||input.brake>.03||
          Math.abs(controls.move.x)+Math.abs(controls.move.y)+Math.abs(controls.look.x)+Math.abs(controls.look.y)>.05||
          Boolean(pad?.buttons?.some(b=>b.pressed));
        if(held){if(driving)placeCamera(dt,neutral,true);updateUI();return true;}
        releaseGate=false;ui.reset();
      }
      const candidate=driving?null:nearestAccessibleVehicle(fleet,camera.position.x,camera.position.z,clear);
      if(candidate){selected=candidate;car=selected.car;}
      near=candidate?'van':
        (Math.abs(camera.position.x-18.65)<1.75&&[-233,-228,-223].some(z=>Math.abs(camera.position.z-z)<1.65)?'game':'');
      if(driving)for(const code of controllerDriveCodes(edges))toggle(code);
      const {steer,gas,brake}=drivingInput(keys,controls,pedals,pad,wet);
      for(const van of fleet){
        const input=driving&&van===selected?{steer,gas,brake,wet}:{steer:0,gas:0,brake:0,wet};
        van.update(dt,input,seconds,fleet.filter(other=>other!==van).map(other=>other.car));
      }
      audio.frame(driving&&!document.hidden&&document.hasFocus(),car.speed,gas,wet,view===2);
      updateUI();
      if(!driving)return false;
      placeCamera(dt,controls,gas>.03||brake>.03||Math.abs(steer)>.05);
      return true;
    }
  };
}
