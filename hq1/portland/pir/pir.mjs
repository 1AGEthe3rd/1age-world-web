import * as T from '../../../space/shared/three.module.js';
import {subscribeInput} from '../../../space/shared/gamepad.mjs';
import {PadReader} from '../../../space/shared/gamepad-model.mjs';
import {createWorldVehicle} from '../../../world/gameplay/vehicle.mjs';
import {createDrivePad} from '../../../world/gameplay/drive-pad.mjs';
import {drivingInput,driveToggle,driveCamera,controllerDriveCodes} from '../../../world/gameplay/driving-session.mjs';
import {createDriveAudio} from '../../../world/gameplay/drive-audio.mjs';
import {point,local,paddockBounds,paddockObstacles,boarding,spectatorSeats,walkSpawn,trackFacing,walkStep,nearSeat} from './paddock.mjs';
import {lapTracker} from '../../../world/gameplay/circuit.mjs';
import {pirCircuit as track} from './track.mjs';
const host=document.querySelector('#track'),status=document.querySelector('#status');
try{
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.1,1700);
 const ambient=new T.HemisphereLight('#aac8ef','#4d5949',1),sun=new T.DirectionalLight('#e9f1ff',1);sun.position.set(-100,180,80);scene.add(ambient,sun);
 const ground=new T.Mesh(new T.PlaneGeometry(2200,1800),new T.MeshStandardMaterial({color:'#465343',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.04;scene.add(ground);
 const count=Math.ceil(track.length/3);
 function ribbon(inner,outer,y,color){
  const verts=[],indices=[];
  for(let i=0;i<=count;i++){const p=track.at(track.length*i/count);for(const d of [inner,outer])verts.push(p.x+p.nx*d,y,p.z+p.nz*d);if(i<count){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide})));
 }
 ribbon(-track.halfWidth,track.halfWidth,.01,'#343a3e');for(const side of [-1,1]){const a=side*(track.halfWidth-.30),b=side*(track.halfWidth-.18);ribbon(Math.min(a,b),Math.max(a,b),.021,'#d8d7cd');}
 const lights=new T.Group();scene.add(lights);
 const colors=['#04f5c0','#f557df','#57a8ff','#ffc96a'];const spacing=12,n=Math.ceil(track.length/spacing);
 const dummy=new T.Object3D();
 for(let side of [-1,1]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(.22,.72,.22),new T.MeshBasicMaterial({color:'#ffffff'}),n);
  for(let i=0;i<n;i++){const p=track.at(track.length*i/n),off=side*(track.halfWidth+1.1);dummy.position.set(p.x+p.nx*off,.43,p.z+p.nz*off);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(colors[Math.floor(i/7)%colors.length]));}
  lights.add(mesh);
  // Continuous paired luminous strips, offset outside the collision envelope.
  const pts=[];for(let i=0;i<=count;i++){const p=track.at(track.length*i/count),off=side*(track.halfWidth+.8);pts.push(new T.Vector3(p.x+p.nx*off,.18,p.z+p.nz*off));}
  lights.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:side===1?'#0af7d5':'#ee58f5'})));
 }
 const start=track.at(20),spawn={x:start.x,z:start.z,heading:start.heading};
 const mark=new T.Mesh(new T.PlaneGeometry(track.halfWidth*2,.55),new T.MeshBasicMaterial({color:'#eeeeee',side:T.DoubleSide}));mark.rotation.x=-Math.PI/2;mark.rotation.z=-start.heading;mark.position.set(start.x,.025,start.z);scene.add(mark);
 // Walkable outside-track spectator apron, original approximate facility layout.
 const axis=track.at(155).heading;
 function box(u,v,y,w,h,d,color,emissive=false){
  const pt=point(u,v),mat=emissive?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.83});
  const mesh=new T.Mesh(new T.BoxGeometry(d,h,w),mat);mesh.rotation.y=axis;mesh.position.set(pt.x,y,pt.z);scene.add(mesh);return mesh;
 }
 box(0,30.5,.025,56,.06,37,'#85877e');
 // Continuous low fence is outside the racing surface; walking remains bounded behind it.
 for(let u=-27;u<=27;u+=3)box(u,12,.72,.09,1.44,.09,'#65716c');
 for(const y of [.23,.74,1.35])box(0,12,y,56,.04,.045,'#65716c');
 box(-15,37,2.5,16,5,12,'#777e7b');box(-15,37,5.14,17,.28,13,'#4b5554');
 for(const u of [-20,-15,-10]){
  box(u,30.95,1.75,3.7,3.25,.12,'#bac4bd');
  for(const y of [.55,1.10,1.65,2.20,2.75])box(u,30.87,y,3.6,.045,.05,'#6d7974');
 }
 for(let row=0;row<6;row++){
  const h=.42+row*.48;
  box(14,32+row*2,h/2,22,h,1.9,'#67716f');
  for(const u of [5,8,11,14,17,20,23]){
   box(u,32+row*2,h+.14,.55,.15,.65,'#35574f');box(u,32.35+row*2,h+.37,.55,.35,.10,'#35574f');
  }
 }
 box(14,39,4.8,24,.20,16,'#45524e');
 for(const u of [2.4,25.6])for(const v of [31.5,46.5])box(u,v,2.4,.16,4.8,.16,'#5b6660');
 for(const seat of spectatorSeats){
  box(seat.u,seat.v,.26,.64,.46,.68,'#345950');
  box(seat.u,seat.v+.34,.55,.64,.6,.10,'#345950');
 }
 box(boarding.u,boarding.v,.064,5,.015,4,'#63776e');
 for(const u of [-26,26]){box(u,25,2.3,.12,4.6,.12,'#53615d');box(u,25,4.58,.5,.15,.5,'#d8e7ce',true);}
 const vehicle=createWorldVehicle(scene,spawn.x,spawn.z,spawn.heading,'#aa424d',{id:'pir-demo',style:'touring',reference:'Circuit demo vehicle',rightHandDrive:false},track.fits);
 const car=vehicle.car,keys=new Set(),reader=new PadReader(),look={yaw:0,pitch:0};let controls={move:{x:0,y:0},look:{x:0,y:0}},driving=false,view=0,night=true,last=0,walker={...walkSpawn},seated=null,walkYaw=trackFacing,walkPitch=0;
 const audio=createDriveAudio();
 const seatButton=document.querySelector('#seat'),driveButton=document.querySelector('#drive');
 const laps=lapTracker(track.length,track.nearest(car.x,car.z).along);
 subscribeInput(input=>{controls=input;});
 function toggle(code){if(!driving)return;if(code==='KeyV'){view=(view+1)%3;look.yaw=look.pitch=0;vehicle.setCockpit(view===2);}else if(code==='KeyM')audio.toggle();else driveToggle(car,code);}
 function activate(){
  if(driving&&Math.abs(car.speed)>.15)return;
  if(driving){driving=false;walker={...walkSpawn};walkYaw=trackFacing;walkPitch=0;audio.silence();}
  else{driving=true;seated=null;}
  view=0;look.yaw=look.pitch=0;vehicle.setCockpit(false);clear();
 }
 function sit(){
  if(driving)return;
  if(seated){walker={u:seated.u,v:seated.v-1.05};seated=null;return;}
  const seat=nearSeat(walker);if(!seat)return;seated=seat;walker={u:seat.u,v:seat.v};walkYaw=trackFacing;walkPitch=0;clear();
 }
 const ui=createDrivePad(activate,toggle);
 driveButton.onclick=()=>{activate();driveButton.blur();};seatButton.onclick=()=>{sit();seatButton.blur();};
 function clear(){keys.clear();reader.reset();ui.reset();controls={move:{x:0,y:0},look:{x:0,y:0}};car.speed=0;audio.silence();}
 for(const event of ['blur','pagehide','gamepaddisconnected','orientationchange'])addEventListener(event,clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 addEventListener('pagehide',e=>{if(!e.persisted)audio.dispose();});
 addEventListener('keydown',e=>{if(e.target?.matches('button,a,input,select'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(!e.repeat){if(e.code==='KeyE')activate();else if(e.code==='KeyF')sit();else toggle(e.code);}keys.add(e.code);});
 addEventListener('keyup',e=>keys.delete(e.code));
 function lighting(){lights.visible=night;scene.background=new T.Color(night?'#06101e':'#b6cedc');scene.fog=new T.Fog(night?'#06101e':'#b6cedc',night?95:350,night?440:1300);ambient.intensity=night?.75:2.1;sun.intensity=night?.4:2;car.lights=night;document.querySelector('#lighting').textContent=night?'Neon':'Day';document.querySelector('#lighting').setAttribute('aria-pressed',String(night));}
 document.querySelector('#lighting').onclick=()=>{night=!night;lighting();};lighting();
 document.querySelector('#reset').onclick=()=>{clear();Object.assign(car,spawn,{speed:0,steer:0,reverse:false});laps.reset(track.nearest(car.x,car.z).along);vehicle.update(0,{gas:0,brake:0,steer:0},0,[]);};
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
 renderer.setAnimationLoop(now=>{const dt=Math.min(.04,Math.max(0,(now-last)/1000||0));last=now;let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}const pad=reader.sample(pads,!document.hidden&&document.hasFocus());if(pad.edges.includes(0)&&!document.activeElement?.matches('button,a'))activate();for(const code of controllerDriveCodes(pad.edges))toggle(code);
 const active=!document.hidden&&document.hasFocus();const input=driving&&active?drivingInput(keys,controls,ui.pedals,pad):{steer:0,gas:0,brake:1};vehicle.update(dt,input,now/1000,[]);const lap=laps.update(track.nearest(car.x,car.z).along);
 audio.frame(driving&&active,car.speed,input.gas,false,view===2);
 ui.render(driving,'',car,['chase','bonnet','cockpit'][view],audio.enabled,'Circuit demo');
 driveButton.textContent=driving?'Return to paddock':'Drive';driveButton.disabled=driving&&Math.abs(car.speed)>.15;
 seatButton.hidden=driving;seatButton.disabled=!seated&&!nearSeat(walker);seatButton.textContent=seated?'Stand':'Sit';
 if(driving)driveCamera(camera,car,view,look,controls,dt);else{
  if(active){
   walkYaw-=controls.look.x*dt*1.8;walkPitch=Math.max(-.7,Math.min(.7,walkPitch-controls.look.y*dt*1.3));
   const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-controls.move.y;
   const s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+controls.move.x;
   if(!seated){const scale=3.8*dt/Math.max(1,Math.hypot(f,s)),w=point(walker.u,walker.v);
    const next=local(w.x+(Math.cos(walkYaw)*s-Math.sin(walkYaw)*f)*scale,w.z+(-Math.sin(walkYaw)*s-Math.cos(walkYaw)*f)*scale);
    walker=walkStep(walker,next.u-walker.u,next.v-walker.v);
   }
  }
  const pos=point(walker.u,walker.v),y=seated?1.28:1.75;camera.position.set(pos.x,y,pos.z);
  camera.lookAt(pos.x-Math.sin(walkYaw)*Math.cos(walkPitch),y+Math.sin(walkPitch),pos.z-Math.cos(walkYaw)*Math.cos(walkPitch));
 }
 document.querySelector('#speed').textContent=Math.round(Math.abs(car.speed)*3.6)+' km/h · '+lap+' laps';renderer.render(scene,camera);});
 status.textContent='Independent prototype · walk the paddock, select a seat, or choose Drive.';
}catch(error){status.textContent='Circuit unavailable on this device. Return to HQ1.';console.error(error);}
