import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {residentialTypes,walkResidential} from './residential-block.mjs';
import {portlandSky} from './weather.mjs';
import {createAnimalWildlife} from './animal-wildlife.mjs';
const $=id=>document.getElementById(id);
try{
 const scene=new T.Scene();scene.background=new T.Color('#aac5d3');scene.fog=new T.Fog('#aac5d3',35,105);
 const camera=new T.PerspectiveCamera(65,1,.1,150),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('district').append(renderer.domElement);
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Residential street walking view');
 const mats=new Map(),unit=new T.BoxGeometry();
 function mat(color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.87}));return mats.get(color);}
 function box(x,y,z,w,h,d,color){const m=new T.Mesh(unit,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m;}
 const ambient=new T.HemisphereLight('#e4efff','#82715c',2.05),sun=new T.DirectionalLight('#fff0d9',2.35);sun.position.set(18,14,11);scene.add(ambient,sun);
 box(0,-.18,0,57,.35,52,'#74866a');box(0,-.035,0,8,.1,52,'#565d60');
 for(const x of [-6,6])box(x,.015,0,2.5,.12,52,'#b9b7ae');
 for(const p of residentialTypes){
  box(p.x,p.h/2,p.z,p.w,p.h,p.d,p.color);box(p.x,p.h+.12,p.z,p.w+.4,.25,p.d+.4,p.roof);
  const direction=p.x<0?1:-1,front=p.x+direction*p.w/2;
  if(p.id==='house'||p.id==='duplex'){
   const roof=new T.Mesh(new T.CylinderGeometry(0,1,1,4),mat(p.roof));
   roof.rotation.y=Math.PI/4;roof.scale.set(p.w*.75,2,p.d*.75);roof.position.set(p.x,p.h+1,p.z);scene.add(roof);
  }
  const count=Math.max(2,Math.floor(p.d/3));
  for(let floor=0;floor<p.floors;floor++)for(let j=0;j<count;j++){
   const z=p.z-p.d/2+(j+.5)*p.d/count,y=1.5+floor*(p.h/p.floors);
   if(floor===0&&j===Math.floor(count/2)){box(front+direction*.04,1.1,z,.11,2.2,1.05,'#4d605e');continue;}
   box(front+direction*.055,y,z,.12,1.25,1.4,'#647e85');box(front+direction*.12,y-.65,z,.20,.12,1.6,'#e1d4c1');
  }
  box((front+direction*6.8)/2,.04,p.z,Math.abs(front)-6.8,.12,1.4,'#c3bdb0');
 }
 const weather=portlandSky(scene,sun,ambient,new Set([mat('#565d60')]));
 const animals=createAnimalWildlife(scene,{region:'us-or-portland',ground:false,origin:{x:0,z:0}});
 let input=emptyInput(),yaw=0,pitch=0,last=0,pointer=null,px=0,py=0;const keys=new Set();
 function reset(){camera.position.set(-6,1.7,21);yaw=0;pitch=0;keys.clear();input=emptyInput();}
 reset();$('reset').onclick=reset;subscribeInput(v=>input=v);
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
 resize();addEventListener('resize',resize);
 const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 addEventListener('keydown',e=>{if(allowed.includes(e.code)&&!e.target?.matches('a,button,input')){e.preventDefault();keys.add(e.code);}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();input=emptyInput();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();input=emptyInput();}});
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.focus({preventScroll:true});pointer=e.pointerId;px=e.clientX;py=e.clientY;canvas.setPointerCapture(pointer);});
 canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;yaw-=(e.clientX-px)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-py)*.004,-1,1);px=e.clientX;py=e.clientY;});
 canvas.addEventListener('lostpointercapture',()=>pointer=null);
 renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
  if(!document.hidden){
   yaw-=input.look.x*dt*1.8;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.4,-1,1);
   const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
   const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
   const d=3.4*dt/Math.max(1,Math.hypot(x,z));const next=walkResidential(camera.position,d*(x*Math.cos(yaw)+z*Math.sin(yaw)),d*(z*Math.cos(yaw)-x*Math.sin(yaw)));camera.position.x=next.x;camera.position.z=next.z;
  }
  camera.rotation.set(pitch,yaw,0,'YXZ');weather?.(dt,camera,false,false);animals.tick(now/1000,camera);renderer.render(scene,camera);
 });
 $('scene-status').hidden=true;
}catch(error){$('scene-status').textContent='Residential 3D review unavailable on this device.';console.error(error);}
