import {createSignalFixtures} from '../world/gameplay/traffic-signals.mjs';
import {approaches,createIntersectionTraffic,vehiclePose} from '../world/gameplay/intersection-controller.mjs';
import {createVehicleFactory,trafficModel} from '../world/gameplay/vehicle-models.mjs';
import {createStairScene} from '../world/gameplay/stair-surface.mjs';
export const trafficLabSuite=Object.freeze({parent:'traffic-cinema-lab',title:'1AGE Intersection Lab',address:'Original intersection simulation',type:'traffic-lab'});
export const stairLabSuite=Object.freeze({parent:'traffic-cinema-lab',title:'1AGE Staircase Lab',address:'Original multilevel walking test',type:'stair-lab'});
export function createStairLab(T){return createStairScene(T);}
export function createTrafficLab(T){
 const scene=new T.Scene();scene.background=new T.Color('#b4cbdc');scene.fog=new T.Fog(scene.background,80,180);
 const ambient=new T.HemisphereLight('#f4f7ff','#777f69',2),sun=new T.DirectionalLight('#fff0d8',2);sun.position.set(30,70,40);scene.add(ambient,sun);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.9}),grass=mat('#69865f'),road=mat('#41474d'),white=mat('#e4e4d8'),concrete=mat('#b6b8b6'),rail=mat('#777c81');
 const cube=new T.BoxGeometry(1,1,1);function box(x,y,z,w,h,d,m){const mesh=new T.Mesh(cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);}
 box(0,-.13,0,126,.25,126,grass);box(0,.015,0,120,.03,9,road);box(0,.02,0,9,.04,120,road);
 for(const side of [-1,1]){
  for(let p=13;p<58;p+=6){box(side*p,.043,0,3,.015,.1,white);box(0,.043,side*p,.1,.015,3,white);}
  box(side*9,.045,side*2.25,.2,.015,4.2,white);box(-side*2.25,.045,side*9,4.2,.015,.2,white);
 }
 // A protected pedestrian observation platform, not an actual street crossing.
 box(0,.09,19,13,.18,12,concrete);box(0,.75,13.1,13,.12,.12,rail);
 for(let x=-6;x<=6;x+=2)box(x,.45,13.1,.09,.9,.09,rail);
 const sim=createIntersectionTraffic(),make=createVehicleFactory(T);
 const cars=sim.cars.map(c=>{const m=make(trafficModel(c.id),c.id);scene.add(m);return m;});
 const signals=approaches.map(a=>{
  const p=vehiclePose(a,-8),x=p.x-a.dz*4.6,z=p.z+a.dx*4.6;
  const fixture=createSignalFixtures(T,[['traffic_signals',x,z]],[]);
  const node=fixture.group.children[0];node.rotation.y=Math.atan2(-a.dx,-a.dz);node.userData={source:'fictional lab',phaseStatus:'simulated coordinated',controlStatus:'lab-only'};scene.add(fixture.group);return fixture;
 });
 function trafficTick(dt){sim.tick(dt);for(let i=0;i<cars.length;i++){const c=sim.cars[i],p=vehiclePose(c.approach,c.s);cars[i].position.set(p.x,.05,p.z);cars[i].rotation.y=p.heading;}for(let i=0;i<signals.length;i++)signals[i].setPhase(sim.controller.phase(approaches[i].axis));}
 trafficTick(0);
 return {scene,spawn:22,stations:[],clear:(x,z)=>Math.abs(x)<6.2&&z>13.6&&z<24.6,weatherExterior:{scene,sun,ambient},trafficTick,trafficLabel:'Coordinated simulated signals · observation platform'};
}
