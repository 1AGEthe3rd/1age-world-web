// Original two-axis intersection simulation. Not a real controller schedule.
export const approaches=Object.freeze([
 {id:'eastbound',axis:'x',dx:1,dz:0,x:0,z:2.2},{id:'westbound',axis:'x',dx:-1,dz:0,x:0,z:-2.2},
 {id:'southbound',axis:'z',dx:0,dz:1,x:-2.2,z:0},{id:'northbound',axis:'z',dx:0,dz:-1,x:2.2,z:0}
]);
export const stopCenter=-11,clearCenter=12;
const stages=[['x','green',22],['x','yellow',4],['x','red',2],['z','green',22],['z','yellow',4],['z','red',2]];
export function createIntersectionController(){
 let index=0,elapsed=0;
 return {phase(axis){const [active,color]=stages[index];return active===axis?color:'red';},
 tick(dt,occupied=false){elapsed+=Math.max(0,Math.min(.05,Number(dt)||0));const [,,duration]=stages[index];if(elapsed>=duration&&!(index%3===2&&occupied)){index=(index+1)%stages.length;elapsed=0;}},
 get stage(){return index;},get allRed(){return index%3===2;}};
}
export function vehiclePose(approach,s){return {x:approach.x+approach.dx*s,z:approach.z+approach.dz*s,heading:Math.atan2(approach.dx,approach.dz)};}
export function createIntersectionTraffic(){
 const controller=createIntersectionController();
 const cars=approaches.flatMap((a,j)=>Array.from({length:3},(_,i)=>({approach:a,id:j*3+i,s:-20-i*14,speed:0,committed:false})));
 function tick(dt){
  dt=Math.max(0,Math.min(.05,Number(dt)||0));if(!dt)return;
  controller.tick(dt,cars.some(c=>c.committed&&c.s<clearCenter));
  for(const a of approaches){
   const lane=cars.filter(c=>c.approach===a).sort((a,b)=>b.s-a.s);
   let leader=null;
   for(const c of lane){
    if(c.s>=58){if(lane.every(o=>o===c||o.s>-49)){c.s=-58;c.speed=0;c.committed=false;}else{c.speed=0;leader=c;continue;}}
    const green=controller.phase(a.axis)==='green';
    let limit=58;if(leader&&leader.s>c.s)limit=Math.min(limit,leader.s-8.5);
    if(!green&&!c.committed)limit=Math.min(limit,stopCenter);
    const gap=Math.max(0,limit-c.s);
    c.speed=Math.min(9,c.speed+2*dt,Math.sqrt(2*4*gap),gap/dt);
    c.s+=c.speed*dt;
    if(c.s>stopCenter+.001)c.committed=true;
    if(c.s>=clearCenter)c.committed=false;
    leader=c;
   }
  }
 }
 return {controller,cars,tick};
}
