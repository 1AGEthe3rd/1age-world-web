import * as T from '../../space/shared/three.module.js';
import {buildReviewRoads} from '../region-review/road-mesh.mjs';
import {mappedCarriageway,lanePose,createLaneSession} from '../../world/gameplay/mapped-lane-drive.mjs';
import {createVehicleFactory,vehicleModels,trafficModel} from '../../world/gameplay/vehicle-models.mjs';
import {drivingInput} from '../../world/gameplay/driving-session.mjs';
import {cinematicDriveTarget,smoothValue} from '../../world/gameplay/cinematic-camera.mjs';
import {drivingRoutes,drivingRoute} from './routes.mjs';
import {createWorldMap} from '../../world/gameplay/world-map.mjs';
import {highwayMapLayer} from '../world-map-adapter.mjs';
const $=id=>document.getElementById(id);
try{
 const selected=drivingRoute(new URLSearchParams(location.search).get('route'));
 for(const r of drivingRoutes){const option=document.createElement('option');option.value=r.id;option.textContent=r.label;$('route').append(option);}
 $('route').value=selected.id;$('route').onchange=()=>{location.search=new URLSearchParams({route:$('route').value}).toString();};
 $('title').textContent=selected.label+' · driving pilot';
 const response=await fetch('../region-review/'+selected.area+'.json');if(!response.ok)throw Error('Mapped geometry unavailable');const data=await response.json();
 const route=mappedCarriageway(data.roads,selected.wayId);if(!route||route.length<150)throw Error('Incomplete source carriageway');
 $('route-info').textContent=route.lanes+' mapped lanes · '+Math.round(route.length)+' m · Exit '+selected.exit+' area · OSM way '+selected.wayId;
 document.body.dataset.route=selected.id;
 const scene=new T.Scene();scene.background=new T.Color('#adc6da');scene.fog=new T.Fog(scene.background,60,500);
 const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,1600),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);$('view').appendChild(renderer.domElement);
 const sun=new T.DirectionalLight('#fff1dc',2);sun.position.set(-100,300,100);scene.add(sun,new T.HemisphereLight('#f1f6ff','#727d68',2));
 const [l,t,r,b]=data.bounds,ground=new T.Mesh(new T.PlaneGeometry(r-l+200,b-t+200),new T.MeshStandardMaterial({color:'#718263'}));ground.rotation.x=-Math.PI/2;ground.position.set((l+r)/2,-.02,(t+b)/2);scene.add(ground,buildReviewRoads(T,data));
 const make=createVehicleFactory(T),model=vehicleModels[0],car=make(model,1);scene.add(car);$('model').textContent=model.label;
 let session=createLaneSession(route);const cars=session.traffic.map(c=>{const m=make(trafficModel(c.modelIndex),c.modelIndex);scene.add(m);return m;});
 const keys=new Set(),pedals={gas:0,brake:0,right:0,left:0};let view=0,last=performance.now(),padDir=0,blend=0,initialized=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).get('cinema')==='off';
 function pose(mesh,agent){const p=lanePose(route,agent.distance,agent.lane);mesh.position.set(p.x,.05,p.z);mesh.rotation.y=p.heading;return p;}
 function clear(){keys.clear();pedals.gas=pedals.brake=0;padDir=0;}
 const map=createWorldMap({button:$('world-map-toggle'),title:'1AGE World · Highway',onInput:clear,onToggle:()=>renderer.domElement.focus({preventScroll:true}),initialScale:.55,getStatus:()=> 'Bounded highway sample'});
 renderer.domElement.tabIndex=0;map.setLayer('highway',highwayMapLayer(data));
 for(const [id,key] of [['gas','gas'],['brake','brake']]){
  const b=$(id);b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);pedals[key]=1;});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>pedals[key]=0);
 }
 $('left').onclick=()=>session.changeLane(-1);$('right').onclick=()=>session.changeLane(1);$('camera').onclick=()=>{view=(view+1)%3;initialized=false;};
 $('reset').onclick=()=>{session=createLaneSession(route);clear();initialized=false;blend=0;};
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyG'&&!e.target?.matches?.('select,input,textarea')){e.preventDefault();map.setOpen(!map.open);return;}if(e.code==='Escape'&&map.open){e.preventDefault();map.setOpen(false);return;}if(e.target?.closest?.('select,input,textarea,.world-map-panel'))return;if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyV'].includes(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat){if(['KeyA','ArrowLeft'].includes(e.code))session.changeLane(-1);if(['KeyD','ArrowRight'].includes(e.code))session.changeLane(1);if(e.code==='KeyV'){view=(view+1)%3;initialized=false;}}}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
 function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean),axis=pad?.axes?.[0]||0,dir=Math.abs(axis)>.65?Math.sign(axis):0;
  if(dir&&dir!==padDir)session.changeLane(dir);padDir=dir;
  const input=document.hidden||!document.hasFocus()?{gas:0,brake:1}:drivingInput(keys,{move:{x:0,y:0}},pedals,pad);
  session.tick(dt,input);
  const p=pose(car,session.player),dx=Math.sin(p.heading),dz=Math.cos(p.heading);
  for(let i=0;i<cars.length;i++){const a=session.traffic[i];cars[i].visible=a.active;pose(cars[i],a);}
  car.visible=view!==1;
  if(view===2&&!reduced){
   blend=smoothValue(blend,session.player.speed<.5&&input.gas<.03&&input.brake<.03?1:0,dt,2.5);const shot=cinematicDriveTarget(p,session.player.speed,blend);
   if(!initialized)camera.position.set(shot.x,shot.y,shot.z);else camera.position.lerp(new T.Vector3(shot.x,shot.y,shot.z),1-Math.exp(-8*dt));camera.lookAt(shot.lookX,shot.lookY,shot.lookZ);
  }else if(view!==1){camera.position.set(p.x-dx*9,4.2,p.z-dz*9);camera.lookAt(p.x+dx*12,1,p.z+dz*12);}
  else{camera.position.set(p.x+dx*2.1,1.55,p.z+dz*2.1);camera.lookAt(p.x+dx*35,1.3,p.z+dz*35);}initialized=true;
  $('camera').textContent=['Chase','Bonnet','Cinematic'][view];
  $('speed').textContent=Math.round(session.player.speed*2.23694)+' mph';$('distance').textContent=session.finished?'End of mapped section — reset to retry':Math.round(session.player.distance)+' / '+Math.round(route.length)+' m · lane '+(session.player.targetLane+1);
  map.updatePose({x:p.x,z:p.z,heading:p.heading,forward:'positive-z'},now);
  renderer.render(scene,camera);renderer.domElement.dataset.rendered='true';renderer.domElement.dataset.distance=String(session.player.distance);renderer.domElement.dataset.lane=String(session.player.lane);requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}catch(e){$('error').textContent=e.message;}
