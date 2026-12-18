import * as T from '../space/shared/three.module.js';
import {subscribeInput} from '../space/shared/gamepad.mjs';
import {emptyInput} from '../space/shared/gamepad-model.mjs';
import {spawn,obstacles,walkStep,zoneAt} from './layout.mjs';
import {validateHomesCatalog,discoverHomes} from './catalog.mjs';
import {publicCityConnection} from '../world/geography/city-registry.mjs';
import {createHomePreview,homeThemes,homeServices} from './my-home.mjs';
const $=id=>document.getElementById(id);
let input=emptyInput(),yaw=spawn.yaw,pitch=0;
const keys=new Set(),home=createHomePreview();
let applyTheme=()=>{};
try{
 const scene=new T.Scene();scene.background=new T.Color('#aac5d3');scene.fog=new T.Fog('#aac5d3',22,65);
 const camera=new T.PerspectiveCamera(66,1,.08,100);
 camera.position.set(spawn.x,1.65,spawn.z);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('district').append(renderer.domElement);
 const unit=new T.BoxGeometry(),mats=new Map();
 function box(x,y,z,w,h,d,color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}));const mesh=new T.Mesh(unit,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);return mesh;}
 const palette={wall:'#e4ded1',sofa:'#416c70',wood:'#9a7252',counter:'#d4d0bf',bed:'#879c9d',planter:'#7c8272'};
 scene.add(new T.HemisphereLight('#fff7e5','#72828b',2.3));const sun=new T.DirectionalLight('#fff2d7',2.2);sun.position.set(-12,18,10);scene.add(sun);
 box(0,-.18,0,20,.35,19,'#7c927f');box(0,.02,0,12,.08,8,'#bb9d78');box(0,.03,-4,12,.08,4,'#b9a88c');box(0,.035,7,3,.07,6,'#d2c5ad');
 box(0,3.22,-1,12.6,.24,10.6,'#8b9b9c');
 for(const o of obstacles)box(o.x,o.h/2,o.z,o.w,o.h,o.d,palette[o.material]);
 applyTheme=theme=>{for(const key of ['wall','sofa','wood','counter','bed'])mats.get(palette[key])?.color.set(theme[key]);};
 // Decorative fixtures are on already-solid furniture or above walking clearance.
 box(-4.9,.99,1,.55,.58,2.8,'#335257');
 box(-3.8,.67,-4.25,2,.22,2.8,'#e2dfd5');box(-3.8,.82,-5.3,1.8,.16,.6,'#f2eadd');
 box(4.8,1,.1,1.45,.1,3.65,'#697d7d');box(4.8,2.48,-.4,1.25,.65,2.7,'#a88364');
 for(const z of [1,-4.3])box(0,3.04,z,2.5,.035,.22,'#fff4cb');
 box(0,2.85,4,2.4,.5,.27,'#e4ded1');box(0,2.85,-2,2,.5,.2,'#e4ded1');
 for(const x of [-7.8,7.8]){box(x,1.15,5.7,.17,1.4,.17,'#765c42');const crown=new T.Mesh(new T.SphereGeometry(.8,9,6),new T.MeshStandardMaterial({color:'#4d7458'}));crown.position.set(x,2.1,5.7);scene.add(crown);}
 for(let x=-9;x<=9;x+=3)box(x,.015,9.8,1.8,.03,.18,'#c9b89d');
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Walkable original apartment courtyard and interior');
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
 resize();addEventListener('resize',resize);
 function reset(){camera.position.set(spawn.x,1.65,spawn.z);yaw=spawn.yaw;pitch=0;keys.clear();input=emptyInput();}
 $('reset').onclick=reset;subscribeInput(v=>input=v);
 const modal=()=>Boolean(document.querySelector('dialog[open]'));
 addEventListener('keydown',e=>{if(modal()||e.target?.matches('input,select,button,a'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();input=emptyInput();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();input=emptyInput();}});
 let pointer=null,px=0,py=0;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.focus({preventScroll:true});pointer=e.pointerId;px=e.clientX;py=e.clientY;canvas.setPointerCapture(pointer);});
 canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId||modal())return;yaw-=(e.clientX-px)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-py)*.004,-1,1);px=e.clientX;py=e.clientY;});
 canvas.addEventListener('lostpointercapture',()=>pointer=null);
 let last=0;renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
  if(!modal()&&!document.hidden){
   yaw-=input.look.x*dt*1.8;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.4,-1,1);
   const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
   const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
   const step=dt*3.4/Math.max(1,Math.hypot(x,z));
   const p=walkStep(camera.position,step*(x*Math.cos(yaw)+z*Math.sin(yaw)),step*(z*Math.cos(yaw)-x*Math.sin(yaw)));
   camera.position.x=p.x;camera.position.z=p.z;
  }
  camera.rotation.set(pitch,yaw,0,'YXZ');const zone=zoneAt(camera.position.x,camera.position.z);if($('zone').textContent!==zone)$('zone').textContent=zone;renderer.render(scene,camera);
 });
 $('scene-status').hidden=true;
}catch(e){$('scene-status').textContent='3D preview unavailable on this device. Residential discovery remains accessible.';}
const menu=$('homes-menu'),catalog=$('catalog'),myHome=$('my-home');let data=null;
function openDialog(dialog){keys.clear();input=emptyInput();if(!dialog.open)dialog.showModal();}
$('menu').onclick=()=>openDialog(menu);$('close-menu').onclick=()=>menu.close();
$('close-catalog').onclick=()=>catalog.close();
for(const dialog of [menu,catalog,myHome])dialog.addEventListener('close',()=>{keys.clear();input=emptyInput();});
async function openCatalog(){if(menu.open)menu.close();openDialog(catalog);$('results').textContent='Loading public records…';try{if(!data){const response=await fetch(new URL('./data/catalog.json',import.meta.url));if(!response.ok)throw Error('unavailable');data=validateHomesCatalog(await response.json());}render();}catch{$('results').textContent='Public catalog unavailable. Try again later.';}}
function render(){if(!data)return;const root=$('results');root.replaceChildren();const rows=discoverHomes(data,{cityId:$('city').value||null,query:$('query').value});if(!rows.length){root.textContent='No matching public records.';return;}
 for(const p of rows){const item=document.createElement('article'),h=document.createElement('h2'),a=document.createElement('p'),status=document.createElement('p');h.textContent=p.name;a.textContent=p.address.line1+', '+p.address.city;status.textContent=p.status;item.append(h,a,status);for(const url of p.sourceUrls){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Official provider';item.append(link);}const connection=publicCityConnection(p);if(connection){const cityLink=document.createElement('a');cityLink.href=connection.entry;cityLink.rel='noopener noreferrer';cityLink.textContent='Explore '+connection.cityName+' (city only)';item.append(cityLink);}root.append(item);}
}
$('discover').onclick=openCatalog;$('open-catalog').onclick=openCatalog;$('city').onchange=render;$('query').oninput=render;

for(const theme of homeThemes){const option=document.createElement('option');option.value=theme.id;option.textContent=theme.name;$('home-theme').append(option);}
for(const service of homeServices){const line=document.createElement('p');line.textContent=service.name+' · '+service.status;$('household-services').append(line);}
function renderHome(){const state=home.snapshot();$('home-theme').value=state.themeId;$('parcel-stage').textContent=state.deliveryLabel+' · Simulation';$('advance-parcel').disabled=state.finished;applyTheme(home.theme());}
$('open-my-home').onclick=()=>{if(menu.open)menu.close();openDialog(myHome);renderHome();};
$('close-my-home').onclick=()=>myHome.close();
$('home-theme').onchange=()=>{home.chooseTheme($('home-theme').value);renderHome();};
$('advance-parcel').onclick=()=>{home.advanceDelivery();renderHome();};
$('reset-home').onclick=()=>{home.reset();renderHome();};
