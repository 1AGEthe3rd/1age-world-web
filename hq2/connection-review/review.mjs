import * as T from '../../space/shared/three.module.js';
import {makeTile} from '../streets.mjs';
import {buildPedestrianSurfaces,surfaceContains} from '../sidewalk-detail.mjs';
const $=id=>document.getElementById(id);
try{
 const response=await fetch('./data.json');if(!response.ok)throw Error('Source package not bundled. Open the GitHub connection review artifact.');const {data,report}=await response.json();
 if(report.status!=='review-only'||report.activated!==false)throw Error('Invalid review manifest');
 const [l,t,r,b]=report.bounds,cx=(l+r)/2,cz=(t+b)/2;
 const scene=new T.Scene();scene.background=new T.Color('#abc0c8');
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('stage').append(renderer.domElement);
 const overview=new T.OrthographicCamera(-500,500,200,-200,.1,3000),camera=new T.PerspectiveCamera(67,1,.08,800);
 overview.position.set(cx,900,cz);overview.up.set(0,0,-1);overview.lookAt(cx,0,cz);
 const ground=new T.Mesh(new T.PlaneGeometry(r-l,b-t),new T.MeshLambertMaterial({color:'#56655d'}));ground.rotation.x=-Math.PI/2;ground.position.set(cx,-.03,cz);scene.add(ground);
 const designs=report.integration?await fetch('../designs.json').then(r=>{if(!r.ok)throw Error('Existing design data unavailable');return r.json();}):{};
 const tile=makeTile(data,designs,true);scene.add(tile.group,new T.HemisphereLight('#f4f6eb','#758073',2));const sun=new T.DirectionalLight('#fff1dc',2);sun.position.set(-80,100,50);scene.add(sun);
 // Overlap seams mark the original district boundaries, not connected roads.
 for(const x of [-1530,-712]){const g=new T.BufferGeometry().setFromPoints([new T.Vector3(x,.22,t),new T.Vector3(x,.22,b)]);scene.add(new T.Line(g,new T.LineBasicMaterial({color:'#f2bf66'})));}
 const ped=buildPedestrianSurfaces(data),water=data.dc.surfaces.filter(([k])=>k==='water').map(([,rings])=>rings);
 const clear=(x,z)=>x>=l&&x<=r&&z>=t&&z<=b&&ped.kind(x,z)!==null&&!water.some(rings=>surfaceContains(rings,x,z))&&!tile.blockers.some(test=>test(x,z))&&!data.dc.buildings.some(([,rings])=>surfaceContains(rings,x,z));
 let walking=false,yaw=0,pitch=0,last=0,drag=null,x=report.spawn?.[0]??cx,z=report.spawn?.[1]??cz;const keys=new Set();
 const valid=Array.isArray(report.spawn)&&clear(x,z)&&!Object.keys(report.errors).length;
 $('view').disabled=!valid;$('status').textContent=report.roads+' ground-level road pieces · '+report.sidewalks+' sidewalk pieces · '+report.crosswalks+' crossings · '+(report.graph.sharedNodeCrossStripCandidate?'shared-node street candidate found':'no verified cross-strip street candidate')+(Object.keys(report.errors).length?' · partial source acquisition':'');
 if(report.integration){const a=report.integration;const status=$('status');status.textContent+=' · '+a.components+' pedestrian components · east seam '+(a.eastSeamDistanceMeters??'unavailable')+' m · '+(a.touchesBothDistricts?'polygon candidate only':'no continuous pedestrian surface');document.body.dataset.integration='true';}
 $('view').onclick=()=>{walking=!walking;keys.clear();$('controls').hidden=!walking;$('view').textContent=walking?'Overview':'Walk mapped sidewalk';};
 addEventListener('keydown',e=>{if(walking&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 for(const button of document.querySelectorAll('[data-key]')){button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);};for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>keys.delete(button.dataset.key));}
 const canvas=renderer.domElement;canvas.onpointerdown=e=>{if(walking){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];}};canvas.onpointermove=e=>{if(drag&&walking){yaw-=(e.clientX-drag[0])*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-.8,.8);drag=[e.clientX,e.clientY];}};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();const half=Math.max((r-l)*.55,(b-t)*.7*w/h);overview.left=-half;overview.right=half;overview.top=half*h/w;overview.bottom=-half*h/w;overview.updateProjectionMatrix();}
 addEventListener('resize',resize);resize();
 renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(walking){const a=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),b=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp')),speed=2.4*dt/Math.max(1,Math.hypot(a,b)),dx=(Math.cos(yaw)*a+Math.sin(yaw)*b)*speed,dz=(-Math.sin(yaw)*a+Math.cos(yaw)*b)*speed;if(clear(x+dx,z))x+=dx;if(clear(x,z+dz))z+=dz;camera.position.set(x,1.68+ped.height(x,z),z);camera.rotation.set(pitch,yaw,0,'YXZ');}
  renderer.render(scene,walking?camera:overview);canvas.dataset.rendered='true';canvas.dataset.mode=walking?'walk':'overview';canvas.dataset.playerX=String(x);canvas.dataset.playerZ=String(z);
 });
}catch(error){$('status').textContent=error.message;}
