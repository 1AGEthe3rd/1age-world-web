// Simulated two-axis THROUGH movements only. No real signal timings, turns, or pedestrian release.
const schedule=Object.freeze([
 ['green','red',24],['yellow','red',4],['red','red',2],
 ['red','green',24],['red','yellow',4],['red','red',2]
]);
export function intersectionPhase(seconds){
 if(!Number.isFinite(seconds))return {ns:'red',ew:'red',pedestrian:'dont-walk',source:'simulation'};
 const t=((seconds%60)+60)%60;let end=0;
 for(const [ns,ew,duration] of schedule){end+=duration;if(t<end)return {ns,ew,pedestrian:'dont-walk',source:'simulation'};}
 return {ns:'red',ew:'red',pedestrian:'dont-walk',source:'simulation'};
}
// Bounds are front-bumper distances along an already approved simulation lane.
// A stop line applies only if the caller explicitly provides a controlled approach.
// Crossing occupancy and turn conflicts require a later intersection graph.
export function followingStep({speed=0,targetSpeed=0,frontClearance=Infinity,stopClearance=Infinity,dt}){
 dt=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 speed=Number.isFinite(speed)?Math.max(0,Math.min(40,speed)):0;
 targetSpeed=Number.isFinite(targetSpeed)?Math.max(0,Math.min(40,targetSpeed)):0;
 const clearance=v=>v===Infinity?Infinity:Number.isFinite(v)?Math.max(0,v):0;
 const available=Math.min(clearance(frontClearance),clearance(stopClearance));
 const target=Math.min(targetSpeed,Math.sqrt(2*3.2*available));
 const next=Math.max(0,speed+Math.max(-5*dt,Math.min(2*dt,target-speed)));
 // Hard distance clamp protects the simulation from tunneling even during a sudden stop.
 const distance=Math.min(available,next*dt);
 return {speed:dt?Math.min(next,distance/dt):speed,distance};
}
export function controlledStopClearance(offset,vehicleLength,line,phase){
 if(!Number.isFinite(offset)||!Number.isFinite(vehicleLength)||vehicleLength<=0||!Number.isFinite(line))return 0;
 const front=offset+vehicleLength/2;
 // Already-past line does not reverse a car. Never allow a red/yellow approach across the line.
 return phase==='green'||front>line+1e-6?Infinity:Math.max(0,line-front-.15);
}
