// Shared, render-only camera assistance. Never alter authoritative player coordinates.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function smoothValue(value,target,dt,rate=7){return value+(target-value)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*rate));}
export function slopeLook(current,ahead,distance){
 if(!Number.isFinite(current)||!Number.isFinite(ahead)||!Number.isFinite(distance)||distance<=.1)return 0;
 return clamp(Math.atan2(ahead-current,distance)*.78,-.32,.38);
}
export function createWalkCinema({reducedMotion=false}={}){
 let tilt=0,manual=0,entry=0;
 return {
  manualLook(){manual=1.3;},
  reset(){tilt=manual=entry=0;},
  enter(){tilt=0;entry=reducedMotion?0:.55;},
  tick(dt,{moving=false,currentFloor=null,aheadFloor=null,distance=1.2,manualLook=false}={}){
   dt=clamp(Number(dt)||0,0,.1);if(manualLook)manual=1.3;else manual=Math.max(0,manual-dt);
   entry=Math.max(0,entry-dt);
   const goal=!reducedMotion&&moving&&!manual?slopeLook(currentFloor,aheadFloor,distance):0;
   tilt=reducedMotion||manualLook?0:smoothValue(tilt,goal,dt,8);
   return {pitchOffset:tilt,entryOpacity:reducedMotion?0:Math.min(.85,entry/.55*.85)};
  }
 };
}
// Optional cinematic chase: eased angle on low speed, returns behind vehicle on acceleration.
export function cinematicDriveTarget(p,speed,stoppedBlend=0){
 const dx=Math.sin(p.heading),dz=Math.cos(p.heading),b=clamp(stoppedBlend,0,1),back=9-2*b,side=4*b;
 return {x:p.x-dx*back+dz*side,y:4.2-.8*b,z:p.z-dz*back-dx*side,lookX:p.x+dx*(12-7*b),lookY:1,lookZ:p.z+dz*(12-7*b)};
}

// The city vehicle points along local -Z (unlike the lane-review vehicle).
// Offset only the render camera; caller must constrain against geometry.
export function cityCinematicTarget(car,look,blend){
 const h=car.heading+(look.yaw||0),b=clamp(blend,0,1);
 const back=6.3+Math.min(1.4,Math.abs(car.speed||0)*.1)-.6*b;
 const side=3.2*b;
 return {x:car.x+Math.sin(h)*back+Math.cos(h)*side,
 y:3.5+(look.pitch||0)*3-.4*b,z:car.z+Math.cos(h)*back-Math.sin(h)*side};
}
// Frame-clock transition: swap independent scenes while fully covered.
// No interpolating coordinates across disconnected geographic spaces.
export function createSceneTransition({reducedMotion=false,fadeOut=.18,fadeIn=.28}={}){
 let phase='idle',elapsed=0,swap=null,opacity=0;
 function cancel(){phase='idle';elapsed=opacity=0;swap=null;}
 return {
  start(fn){
   if(phase!=='idle'||typeof fn!=='function')return false;
   if(reducedMotion){fn();return true;}
   swap=fn;phase='out';elapsed=opacity=0;return true;
  },
  reveal(){
   if(reducedMotion||phase!=='idle')return false;
   phase='in';elapsed=0;opacity=1;return true;
  },
  cancel,
  tick(dt){
   const step=clamp(Number(dt)||0,0,.1);if(phase==='idle')return 0;
   elapsed+=step;
   if(phase==='out'){
    opacity=clamp(elapsed/fadeOut,0,1);
    if(elapsed>=fadeOut){
     const fn=swap;swap=null;phase='in';elapsed=0;opacity=1;
     fn();
    }
   }else{
    opacity=1-clamp(elapsed/fadeIn,0,1);
    if(elapsed>=fadeIn)cancel();
   }
   return opacity;
  },
  get active(){return phase!=='idle';},get opacity(){return opacity;}
 };
}
