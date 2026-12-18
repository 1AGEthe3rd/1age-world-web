import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {arenaConfig} from './config.mjs';
import {exteriorSpawn,interiorSpawn,nearEntrance,nearSeat,standPosition,seatPose,nearExit,stepWalk} from './layout.mjs';
import {buildExterior,buildBowl} from './geometry.mjs';
import {mountSportsSection} from '../media/sports-ui.mjs';
const config=arenaConfig(new URLSearchParams(location.search).get('venue')||'portland-moda-center');
const status=document.querySelector('#status'),host=document.querySelector('#scene'),enter=document.querySelector('#enter'),seat=document.querySelector('#seat'),watch=document.querySelector('#watch'),media=document.querySelector('#media'),nav=document.querySelector('#navigation');
if(!config){status.textContent='Arena not enabled.';enter.disabled=true;}else try{
 document.querySelector('#transit').hidden=config.city!=='Portland';
 document.title='1AGE World · '+config.name;document.querySelector('#venue').textContent=config.name;document.querySelector('#district').href=config.districtUrl;
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(68,1,.1,240);
 function makeScene(zone){const scene=new T.Scene();scene.add(new T.HemisphereLight('#e5edff','#73716a',zone==='inside'?2.2:2));const light=new T.DirectionalLight('#fff4df',zone==='inside'?1.4:2.2);light.position.set(-18,35,14);scene.add(light);(zone==='inside'?buildBowl:buildExterior)(scene,config);return scene;}
 const scenes={outside:makeScene('outside'),inside:null};let zone='outside',pose={...exteriorSpawn},selected=null,controls=emptyInput(),last=0,drag=null;
 const keys=new Set();subscribeInput(input=>{controls=input;});
 function clear(){keys.clear();controls=emptyInput();drag=null;}
 for(const event of ['blur','pagehide','gamepaddisconnected','orientationchange'])addEventListener(event,clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 function changeZone(){if(zone==='outside'&&nearEntrance(pose)){zone='inside';scenes.inside??=makeScene('inside');pose={...interiorSpawn};selected=null;clear();}
 else if(zone==='inside'&&!selected&&nearExit(pose)){zone='outside';pose={x:0,z:40,yaw:Math.PI,pitch:0};clear();}}
 function sit(){if(zone!=='inside')return;if(selected){pose=standPosition(selected);selected=null;}else{const s=nearSeat(pose);if(s){selected=s;pose=seatPose(s);}}clear();}
 function showMedia(){if(zone!=='inside'||media.open)return;clear();const content=document.querySelector('#media-content');content.replaceChildren();mountSportsSection(content,{city:config.city,venueId:config.id,showDestination:false});media.showModal();}
 function closeMedia(){media.close();}
 media.addEventListener('close',()=>{document.querySelector('#media-content').replaceChildren();clear();watch.focus({preventScroll:true});});
 nav.addEventListener('close',clear);
 enter.onclick=()=>{changeZone();enter.blur();};seat.onclick=()=>{sit();seat.blur();};watch.onclick=showMedia;document.querySelector('#close-media').onclick=closeMedia;document.querySelector('#menu').onclick=()=>{clear();nav.showModal();};document.querySelector('#close-nav').onclick=()=>nav.close();
 addEventListener('keydown',e=>{if(media.open||nav.open||e.target?.matches('button,a,input,select'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(!e.repeat){if(e.code==='KeyE')changeZone();if(e.code==='KeyF')sit();if(e.code==='KeyM')showMedia();}keys.add(e.code);});addEventListener('keyup',e=>keys.delete(e.code));
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&!media.open&&!nav.open){drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);}});
 renderer.domElement.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;pose.yaw-=(e.clientX-drag.x)*.004;pose.pitch=Math.max(-.75,Math.min(.75,pose.pitch-(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>{drag=null;});
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
 renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;
  if(!media.open&&!nav.open&&!document.hidden&&document.hasFocus()){
   pose.yaw-=controls.look.x*dt*1.9;pose.pitch=Math.max(-.75,Math.min(.75,pose.pitch-controls.look.y*dt*1.2));
   if(!selected){const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-controls.move.y,s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+controls.move.x,k=4*dt/Math.max(1,Math.hypot(f,s));pose=stepWalk(zone,pose,(Math.cos(pose.yaw)*s-Math.sin(pose.yaw)*f)*k,(-Math.sin(pose.yaw)*s-Math.cos(pose.yaw)*f)*k);}
  }
  const inside=zone==='inside';enter.textContent=inside?'Exit':'Enter';enter.disabled=inside?!!selected||!nearExit(pose):!nearEntrance(pose);seat.hidden=watch.hidden=!inside;seat.textContent=selected?'Stand':'Sit';seat.disabled=!selected&&!nearSeat(pose);
  document.querySelector('#mode').textContent=inside?(selected?'Seated':'Arena'):'Plaza';status.textContent=inside?'': 'Walk toward the entrance.';
  status.hidden=inside;
  const y=selected?1.27:1.75;camera.position.set(pose.x,y,pose.z);camera.lookAt(pose.x-Math.sin(pose.yaw)*Math.cos(pose.pitch),y+Math.sin(pose.pitch),pose.z-Math.cos(pose.yaw)*Math.cos(pose.pitch));renderer.render(scenes[zone],camera);
 });
}catch(error){status.textContent='Arena unavailable on this device.';enter.disabled=true;console.error(error);}
