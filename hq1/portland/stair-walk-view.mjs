import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {createStairScene} from '../../world/gameplay/stair-surface.mjs';
import {createSurfaceWalker} from '../../world/gameplay/surface-walker.mjs';
import {createWalkCinema} from '../../world/gameplay/cinematic-camera.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status');
const lab=createStairScene(T),walker=createSurfaceWalker({surfaceHeight:lab.surfaceHeight,clear:lab.clear,x:0,z:lab.spawn});
const camera=new T.PerspectiveCamera(64,1,.08,70),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const canvas=renderer.domElement,cinema=createWalkCinema(),motion=matchMedia('(prefers-reduced-motion: reduce)'),keys=new Set();
let input=emptyInput(),yaw=0,pitch=0,drag=null,last=0;
subscribeInput(value=>{input=value;});
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
addEventListener('keydown',e=>{if(e.target.closest?.('input,button,a')||!movement.has(e.code))return;e.preventDefault();keys.add(e.code);});
addEventListener('keyup',e=>keys.delete(e.code));
function reset(){keys.clear();input=emptyInput();drag=null;cinema.reset();}
for(const event of ['blur','pagehide','orientationchange','gamepaddisconnected'])addEventListener(event,reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
$('cinema').onchange=()=>cinema.reset();motion.addEventListener?.('change',()=>cinema.reset());
canvas.onpointerdown=e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.004,-.75,.75);drag.x=e.clientX;drag.y=e.clientY;cinema.manualLook();};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.05,(now-(last||now))/1000));last=now;
 const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
 const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
 yaw-=input.look.x*dt*1.65;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.75,.75);
 const scale=2.6*dt/Math.max(1,Math.hypot(x,z)),dx=(Math.cos(yaw)*x+Math.sin(yaw)*z)*scale,dz=(-Math.sin(yaw)*x+Math.cos(yaw)*z)*scale;
 const before=walker.pose,p=walker.step(dx,dz),moving=Math.hypot(p.x-before.x,p.z-before.z)>1e-5;
 const forward=z<-.05,manual=!!drag||Math.abs(input.look.x)+Math.abs(input.look.y)>.05;
 const enabled=$('cinema').checked&&!motion.matches;
 // Read the actual walking surface ahead in the direction of the user's view.
 const ahead=moving&&forward?walker.lookAhead(-Math.sin(yaw),-Math.cos(yaw),1.2):null;
 const assist=cinema.tick(dt,{moving:enabled&&moving&&forward,currentFloor:p.floor,aheadFloor:ahead,distance:1.2,manualLook:manual||!enabled});
 const cameraY=walker.cameraY(dt,{reducedMotion:!enabled});
 camera.position.set(p.x,cameraY,p.z);camera.rotation.set(pitch+assist.pitchOffset,yaw,0,'YXZ');
 status.dataset.floor=p.floor.toFixed(3);status.dataset.z=p.z.toFixed(3);status.dataset.x=p.x.toFixed(3);status.dataset.pitch=assist.pitchOffset.toFixed(4);status.dataset.eye=cameraY.toFixed(3);
 const label='Floor '+p.floor.toFixed(2)+' m · '+(enabled?'cinematic assistance':'direct view')+' · '+(p.floor===0?'lower landing':p.floor>=3.2-1e-8?'upper level':'stair flight');
 if(status.textContent!==label)status.textContent=label;
 renderer.render(lab.scene,camera);
});
