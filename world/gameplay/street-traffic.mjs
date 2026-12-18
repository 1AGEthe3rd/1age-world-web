// Reusable bounded straight-lane preview; not a traffic graph or tracked real motorists.
import {followingStep} from './intersection-control.mjs';
import {trafficModel,createVehicleFactory} from './vehicle-models.mjs';
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function planStreetFleet(lanes,{maxCount=12,spacing=22,speed=7}={}){
 if(!Array.isArray(lanes)||!lanes.length||!Number.isInteger(maxCount)||maxCount<1||maxCount>48||!Number.isFinite(spacing)||spacing<12||!Number.isFinite(speed)||speed<=0||speed>12)throw Error('Invalid street preview configuration');
 const ids=new Set(),plans=[];
 for(const l of lanes){
  if(typeof l.id!=='string'||ids.has(l.id)||!validPoint(l.from)||!validPoint(l.to))throw Error('Invalid lane');ids.add(l.id);
  const dx=l.to[0]-l.from[0],dz=l.to[1]-l.from[1],length=Math.hypot(dx,dz);
  if(length<24||length>5000)throw Error('Invalid preview lane length');
  const count=Math.max(1,Math.floor(length/spacing));
  plans.push({id:l.id,from:[...l.from],to:[...l.to],length,heading:Math.atan2(dx,dz),count});
 }
 // Round-robin so both directions are populated before adding more agents.
 const fleet=[];
 for(let slot=0;slot<Math.max(...plans.map(p=>p.count));slot++)for(const p of plans){
  if(slot>=p.count||fleet.length>=maxCount)continue;
  fleet.push({lane:p,model:trafficModel(fleet.length),offset:(slot+.5)*p.length/p.count,speed:0,targetSpeed:speed,visible:false});
 }
 return fleet;
}
export function stepStreetFleet(fleet,dt,mode='off',density=1){
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)),fraction=Number.isFinite(density)?Math.max(0,Math.min(1,density)):0;
 const active=mode==='preview'?Math.ceil(fleet.length*fraction):0;
 // Snapshot all agents, including hidden ones, so density changes do not create overlapping cars.
 const old=fleet.map(a=>({offset:a.offset,length:a.model.length,lane:a.lane.id}));
 for(const [i,a] of fleet.entries()){
  if(mode==='preview'){
   const front=old.filter((q,j)=>j!==i&&q.lane===a.lane.id).map(q=>{
    const arc=(q.offset-old[i].offset+a.lane.length)%a.lane.length;
    return Math.max(0,arc-(a.model.length+q.length)/2-2);
   });
   const available=Math.min(Infinity,...front);
   const move=followingStep({speed:a.speed,targetSpeed:a.targetSpeed,frontClearance:available,dt:step});
   a.speed=move.speed;a.offset=(a.offset+move.distance)%a.lane.length;
  }else a.speed=0;
  const t=a.offset/a.lane.length;
  a.point=[a.lane.from[0]+(a.lane.to[0]-a.lane.from[0])*t,a.lane.from[1]+(a.lane.to[1]-a.lane.from[1])*t];
  // Hide near endpoints before wrapping, so no visible jump across the street.
  a.visible=i<active&&a.offset>=a.model.length/2+1&&a.offset<=a.lane.length-a.model.length/2-1;
 }
 return {kind:mode==='preview'?'preview':mode==='live'?'unavailable':'off',active:fleet.filter(a=>a.visible).length};
}
export function createStreetTraffic(T,scene,{lanes,maxCount=12,speed=7,mode='off',density=1,groundY=.04}){
 const fleet=planStreetFleet(lanes,{maxCount,speed}),group=new T.Group(),factory=createVehicleFactory(T);
 group.name='Street vehicle preview · simulation';scene.add(group);
 const meshes=fleet.map((a,i)=>{const g=factory(a.model,i);g.visible=false;group.add(g);return g;});
 let selected=mode,fraction=density;
 return {group,fleet,setMode(v){selected=['off','preview','live'].includes(v)?v:'off';},setDensity(v){fraction=v;},tick(dt){const profile=stepStreetFleet(fleet,dt,selected,fraction);for(let i=0;i<fleet.length;i++){const a=fleet[i],m=meshes[i];m.visible=a.visible;m.position.set(a.point[0],groundY,a.point[1]);m.rotation.y=a.lane.heading;}return profile;},dispose(){group.removeFromParent();}};
}
