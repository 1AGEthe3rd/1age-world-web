// Both HQs use this reference-derived runtime, not the old variable-delta motor.
import {createReferenceCar,stepReferenceCar,createFixedStep,interpolateReference} from './reference-drive.mjs';
const flat=()=>0;
export function overlapsVehicle(a,b,padding=0.02){
 if(!b||a===b||Math.hypot(a.x-b.x,a.z-b.z)>4.6+padding)return false;
 const axes=h=>[[Math.cos(h),-Math.sin(h)],[Math.sin(h),Math.cos(h)]];
 const A=axes(a.heading),B=axes(b.heading);
 const span=(basis,u,v)=>(.92+padding)*Math.abs(basis[0][0]*u+basis[0][1]*v)+(2.05+padding)*Math.abs(basis[1][0]*u+basis[1][1]*v);
 return [...A,...B].every(([u,v])=>Math.abs((a.x-b.x)*u+(a.z-b.z)*v)<span(A,u,v)+span(B,u,v));
}
export function createCityVehicleMotion({x,z,heading,driverSide,fitsRoad,height=flat}){
 if(typeof fitsRoad!=='function'||typeof height!=='function')throw TypeError('City road and height predicates required');
 const car=createReferenceCar({x,z,heading,driverSide,height});
 let prior={...car},pose={...car},raw={gas:0,brake:0,steer:0},parked=[];
 const fits=(x,z,heading)=>fitsRoad(x,z,heading)&&!parked.some(other=>overlapsVehicle({x,z,heading},other));
 const clock=createFixedStep(dt=>{prior={...car};stepReferenceCar(car,raw,dt,{height,fits});});
 function stop(){car.speed=0;car.steer=0;car.acceleration=0;car.reverse=false;car.heaveVelocity=0;car.collision=false;prior={...car};pose={...car};clock.reset();}
 function update(dt,input,obstacles=[]){
  raw=input;parked=Array.isArray(obstacles)?obstacles.filter(other=>other&&other!==car):[];
  // Do not keep spending collision queries on parked vehicles; preserve their pose.
  if(!raw.gas&&!raw.brake&&!raw.steer&&Math.abs(car.speed)<.001&&Math.abs(car.steer)<.001&&Math.abs(car.pitch)<.001&&Math.abs(car.roll)<.001&&Math.abs(car.heaveVelocity)<.001){prior={...car};pose={...car};clock.reset();return pose;}
  const {alpha}=clock.advance(dt);pose=interpolateReference(prior,car,alpha);return pose;
 }
 return {car,update,stop,get pose(){return pose;}};
}
