// Shared reference-derived vehicle physics. City and laboratory geometry are injected.
// Metres, seconds, kg, N, radians. Not a physical product engineering model.
import {vehicleFootprint} from './road-geometry.mjs';
import {automaticDrive} from './driving-session.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=v=>clamp(Number.isFinite(v)?v:0,0,1);
const approach=(v,t,d)=>v+Math.sign(t-v)*Math.min(Math.abs(t-v),d);
export const referenceSpec=Object.freeze({mass:1450,wheelbase:2.6,track:1.7,wheelRadius:.34,forwardLimit:13.4,reverseLimit:3.2,driveForce:4900,brakeForce:10500});
export const labBounds=Object.freeze({minX:-24,maxX:24,minZ:-80,maxZ:80});
export const labObstacles=Object.freeze([
 Object.freeze({x:10,z:-18,w:5,d:8,h:2.5}),
 Object.freeze({x:-15,z:12,w:4,d:5,h:1.1}),
 Object.freeze({x:15,z:48,w:5,d:7,h:1.1})
]);
// Original test geometry only: smooth 1.8m hill with a plateau and a low speed bump.
export function labHeight(x,z){
 const ramp=clamp((18-z)/24,0,1),down=clamp((-24-z)/24,0,1);
 const smooth=t=>t*t*(3-2*t);
 const bump=Math.max(0,1-Math.abs(z-49)/1.5);
 return 1.8*(smooth(ramp)-smooth(down))+.10*bump;
}
export function labFits(x,z,heading){
 return vehicleFootprint(x,z,heading,(px,pz)=>px>labBounds.minX+.2&&px<labBounds.maxX-.2&&pz>labBounds.minZ+.2&&pz<labBounds.maxZ-.2&&!labObstacles.some(o=>Math.abs(px-o.x)<=o.w/2+.2&&Math.abs(pz-o.z)<=o.d/2+.2));
}
export function sampleGround(car,height=labHeight){
 const c=Math.cos(car.heading),s=Math.sin(car.heading),half=referenceSpec.wheelbase/2,side=referenceSpec.track/2;
 const at=(x,z)=>height(car.x+x*c+z*s,car.z-x*s+z*c);
 const wheels=[at(-side,-half),at(side,-half),at(-side,half),at(side,half)];
 const front=(wheels[0]+wheels[1])/2,rear=(wheels[2]+wheels[3])/2,left=(wheels[0]+wheels[2])/2,right=(wheels[1]+wheels[3])/2;
 return {wheels,y:(front+rear)/2,pitch:Math.atan2(front-rear,referenceSpec.wheelbase),roll:Math.atan2(right-left,referenceSpec.track)};
}
export function createReferenceCar({x=0,z=62,heading=0,driverSide=-1,height=labHeight}={}){
 const car={x,z,heading,speed:0,steer:0,reverse:false,driverSide,y:0,pitch:0,roll:0,heaveVelocity:0,acceleration:0,wheelSpin:0,suspension:[0,0,0,0],collision:false};
 const g=sampleGround(car,height);Object.assign(car,{y:g.y,pitch:g.pitch,roll:g.roll});return car;
}
export function stepReferenceCar(car,raw,dt,{height=labHeight,fits=labFits}={}){
 if(!Number.isFinite(dt)||dt<=0||dt>.025)throw RangeError('Use a fixed physics step of at most 25ms');
 const p=referenceSpec,old=car.speed,ground=sampleGround(car,height);
 const input=automaticDrive(car,{gas:unit(raw.gas),brake:unit(raw.brake),steer:clamp(Number.isFinite(raw.steer)?raw.steer:0,-1,1),wet:!!raw.wet});
 const grip=input.wet?.62:.9,steerTarget=-input.steer*.58/(1+.075*Math.abs(old));
 car.steer=approach(car.steer,steerTarget,2.8*dt);
 // Approximate longitudinal force balance; grade opposes travel uphill.
 const direction=car.reverse?-1:1,limit=car.reverse?p.reverseLimit:p.forwardLimit;
 const drive=input.gas*p.driveForce*(car.reverse?.52:1)*(1-.40*Math.min(1,Math.abs(old)/limit));
 const grade=-9.81*Math.sin(ground.pitch),drag=.23+.011*old*old;
 const accel=clamp(direction*drive/p.mass+grade,-grip*9.81,grip*9.81);
 let next=old;
 if(input.brake>0){next=approach(old,0,(Math.min(p.brakeForce/p.mass,grip*9.81)*input.brake+drag)*dt);}
 else if(input.gas>0){next=clamp(approach(old+accel*dt,0,drag*dt),-p.reverseLimit,p.forwardLimit);}
 else {next=Math.abs(old)<.12?0:approach(old+grade*dt,0,(drag+.38)*dt);}
 // Limit turning by estimated lateral grip rather than instant rotation.
 const yawRate=clamp(next*Math.tan(car.steer)/p.wheelbase,-grip*9.81/Math.max(1,Math.abs(next)),grip*9.81/Math.max(1,Math.abs(next)));
 const h=car.heading+yawRate*dt,mid=(car.heading+h)/2,x=car.x-Math.sin(mid)*next*dt,z=car.z-Math.cos(mid)*next*dt;
 car.collision=!fits(x,z,h);
 if(car.collision){next=0;}else{car.x=x;car.z=z;car.heading=h;car.wheelSpin+=next*dt/p.wheelRadius;}
 car.speed=next;car.acceleration=(next-old)/dt;
 const target=sampleGround(car,height);
 // Damped vertical chassis response and bounded wheel travel (visual approximation).
 car.heaveVelocity+=(target.y-car.y)*55*dt-car.heaveVelocity*13*dt;
 car.y+=car.heaveVelocity*dt;
 const ease=1-Math.exp(-9*dt);
 car.pitch+=(target.pitch+clamp(car.acceleration*.012,-.08,.08)-car.pitch)*ease;
 car.roll+=(target.roll-clamp(next*yawRate*.016,-.10,.10)-car.roll)*ease;
 car.suspension=target.wheels.map((v,i)=>clamp(v-car.y-(i<2?1:-1)*Math.tan(car.pitch)*p.wheelbase/2-(i%2?1:-1)*Math.tan(car.roll)*p.track/2,-.18,.18));
 return car;
}
export function createFixedStep(step,{interval=1/60,maxSteps=6}={}){
 if(typeof step!=='function'||!Number.isFinite(interval)||interval<=0||interval>.025||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>12)throw TypeError('Invalid fixed step');
 let carry=0;
 return {advance(seconds){carry+=clamp(Number.isFinite(seconds)?seconds:0,0,interval*maxSteps);let n=0;while(carry+1e-10>=interval&&n<maxSteps){step(interval);carry=Math.max(0,carry-interval);n++;}return {steps:n,alpha:clamp(carry/interval,0,1)};},reset(){carry=0;}};
}
export function interpolateReference(previous,current,alpha){
 const t=clamp(alpha,0,1),mix=(a,b)=>a+(b-a)*t;
 return {...current,...Object.fromEntries(['x','z','heading','y','pitch','roll','wheelSpin','steer'].map(k=>[k,mix(previous[k],current[k])])),suspension:current.suspension.map((v,i)=>mix(previous.suspension[i],v))};
}
