import * as T from '../../../space/shared/three.module.js';
import {subscribeInput} from '../../../space/shared/gamepad.mjs';
import {emptyInput} from '../../../space/shared/gamepad-model.mjs';
import {createPassengerRoute} from '../../../world/transit/passenger.mjs';
import {line6} from '../transit-data.mjs';
const $=id=>document.getElementById(id),status=$('status');
try{
 const sim=createPassengerRoute(line6.stops,2),r=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});r.setPixelRatio(Math.min(devicePixelRatio,1.5));$('scene').append(r.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.1,190);scene.background=new T.Color('#aabfc9');scene.fog=new T.Fog('#aabfc9',45,145);scene.add(new T.HemisphereLight('#edf4ff','#6a675e',2.2));const sun=new T.DirectionalLight('#fff3df',2);sun.position.set(-15,25,8);scene.add(sun);
 const city=new T.Group(),bus=new T.Group();scene.add(city,bus);const mats=new Map(),geo=new T.BoxGeometry();
 function box(g,x,y,z,w,h,d,color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.78}));const o=new T.Mesh(geo,mats.get(color));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o;}
 function text(g,value,x,y,z,w=3,h=.5){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#17242b';ctx.fillRect(0,0,512,128);ctx.fillStyle='#ffdb76';ctx.textAlign='center';ctx.font='bold 29px system-ui';ctx.fillText(value,256,76,488);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));m.position.set(x,y,z);g.add(m);return m;}
 const spacing=75;
 box(city,0,-.08,spacing*3,18,.15,spacing*8+80,'#4a4f52');for(const x of [-7.5,7.5])box(city,x,.08,spacing*3,3,.16,spacing*8+80,'#b7b8af');
 for(let i=0;i<line6.stops.length;i++){
  const z=i*spacing;box(city,7.8,2.7,z,3.0,.16,7.6,'#516b70');for(const d of [-3,3])box(city,8.9,1.36,z+d,.14,2.72,.14,'#4a5d60');
  box(city,9.05,1.2,z,.1,2.3,6.6,'#849da4');box(city,8.55,.46,z,1,.18,3.6,'#797e75');box(city,8.9,.85,z,.12,.6,3.6,'#797e75');
  box(city,6.2,1.45,z-4,.09,2.9,.09,'#505c5c');text(city,'6 · '+line6.stops[i].street,6.2,2.5,z-4,3,.48);
  box(city,6.35,.09,z,.34,.04,5.6,'#d0ad51');
  for(const x of [-16,17]){box(city,x,3.4,z+19,10,6.8,22,i%2?'#b7a491':'#827c71');for(let j=-6;j<=6;j+=4)box(city,x,2.1,z+19+j,10.08,1.5,.9,'#4e6269');}
 }
 for(let z=-30;z<spacing*8;z+=8)box(city,0,.005,z,.11,.01,4.5,'#dfc86a');
 // Original low-floor bus interpretation with openable front passenger door and walkable aisle.
 box(bus,0,.36,0,2.55,.42,12,'#77848a');box(bus,0,2.95,0,2.55,.18,12,'#d3d9d7');
 for(const x of [-1.28,1.28])for(const z of [-3.8,0,3.4]){
  if(x>0&&z===-3.8)continue;
  box(bus,x,.92,z,.09,1.12,3.3,'#d9dfde');box(bus,x,2.68,z,.09,.42,3.3,'#c9d3d4');box(bus,x,.60,z,.12,.18,3.3,'#3e829b');
  box(bus,x,1.94,z,.05,1.1,3.15,'#839aa5'); // original visual panels removed below for clear window view
  bus.children.at(-1).material=new T.MeshStandardMaterial({color:'#8fabbc',transparent:true,opacity:.22,depthWrite:false});
 }
 for(const z of [-5.95,5.95]){box(bus,0,1.0,z,2.55,1.3,.1,'#c2cccf');box(bus,0,2.08,z,2.55,1.3,.1,'#52727f');text(bus,'6 · MLK',0,2.65,z+Math.sign(z)*.06,2.2,.35);}
 for(const x of [-1.0,1.0])for(const z of [-1.8,-.4,1.2,2.8,4.2]){
  box(bus,x,.9,z,.55,.20,.54,'#395c76');box(bus,x,1.24,z+.27,.55,.62,.12,'#395c76');box(bus,x,.65,z,.12,.34,.12,'#526162');
 }
 for(const z of [-3.8,-1.5,1.1,3.8])for(const x of [-.67,.67])box(bus,x,1.7,z,.045,2.5,.045,'#e0bb53');
 for(const x of [-.67,.67])box(bus,x,2.69,.3,.055,.055,9.4,'#e0bb53');
 box(bus,.78,1.1,-5,.38,.65,.4,'#46565d');box(bus,.78,1.49,-5,.36,.12,.38,'#335b5f');
 // Additional passenger-space details: fare reader, priority area, stop-request controls and driver zone.
 box(bus,1.02,1.22,-4.65,.34,.72,.30,'#46545a');box(bus,1.02,1.64,-4.65,.30,.08,.26,'#243b42');box(bus,1.02,1.69,-4.65,.22,.04,.18,'#75c5b4');
 box(bus,.35,.405,-4.55,.82,.035,1.35,'#657f83');text(bus,'PRIORITY / MOBILITY AREA',-.10,.91,-4.55,1.25,.22);
 for(const z of [-3.2,-1.3,.7,2.7,4.5]){box(bus,-1.20,1.72,z,.08,.18,.08,'#b94d42');box(bus,-1.20,1.82,z,.13,.06,.13,'#df6654');}
 for(const z of [-4.0,-2.1,.0,2.1,4.0]){box(bus,-.92,1.45,z,.045,1.45,.045,'#d9b85e');box(bus,.92,1.45,z,.045,1.45,.045,'#d9b85e');}
 box(bus,-.92,.77,-5.45,.55,.92,.78,'#39474e');box(bus,-.92,1.27,-5.45,.55,.10,.78,'#5d747b');text(bus,'DRIVER',-.92,2.03,-5.85,.72,.22);
 box(bus,0,2.74,0,.9,.20,.09,'#243c45');text(bus,'NEXT STOP · '+line6.stops[2].name,0,2.74,-.10,1.9,.25);

 for(const z of [-3.9,3.7])for(const x of [-1.2,1.2]){const w=new T.Mesh(new T.CylinderGeometry(.51,.51,.27,20),new T.MeshStandardMaterial({color:'#23292c'}));w.rotation.z=Math.PI/2;w.position.set(x,.51,z);bus.add(w);}
 const door=box(bus,1.29,1.61,-4.1,.10,2.50,1.25,'#566d77');const ramp=box(bus,1.95,.19,-4.1,1.30,.08,1.1,'#888f8e');
 bus.position.x=4.3;
 let pose={x:7,z:-3.8,yaw:0,pitch:0},controls=emptyInput(),last=0;const keys=new Set();subscribeInput(v=>{controls=v;});
 function clear(){keys.clear();controls=emptyInput();}
 function board(){if(sim.aboard){if(sim.leave())pose={x:7,z:-3.8,yaw:0,pitch:0};}else if(sim.board())pose={x:0,z:-3.8,yaw:Math.PI,pitch:0};clear();}
 function sit(){if(sim.sit())pose={x:sim.seated?-.82:0,z:1.2,yaw:0,pitch:0};clear();}
 $('board').onclick=()=>{board();$('board').blur();};$('sit').onclick=()=>{sit();$('sit').blur();};$('request').onclick=()=>sim.request();$('next').onclick=()=>{sim.depart(1);$('next').blur();};$('prev').onclick=()=>{sim.depart(-1);$('prev').blur();};
 $('menu').onclick=()=>{clear();$('nav').showModal();};$('close').onclick=()=>$('nav').close();$('nav').addEventListener('close',clear);
 for(const e of ['blur','pagehide','gamepaddisconnected','orientationchange'])addEventListener(e,clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 addEventListener('keydown',e=>{if($('nav').open||e.target?.matches('button,a'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!e.repeat&&e.code==='KeyE')board();keys.add(e.code);});addEventListener('keyup',e=>keys.delete(e.code));
 function resize(){r.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 r.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;const active=!document.hidden&&document.hasFocus()&&!$('nav').open;
  if(active){sim.tick(dt);pose.yaw-=controls.look.x*dt*1.7;pose.pitch=Math.max(-.65,Math.min(.65,pose.pitch-controls.look.y*dt*1.2));
   if(!sim.seated){const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-controls.move.y,s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+controls.move.x,k=2.7*dt/Math.max(1,Math.hypot(f,s));const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));pose.x=clamp(pose.x+(Math.cos(pose.yaw)*s-Math.sin(pose.yaw)*f)*k,sim.aboard?-.48:6.2,sim.aboard?.48:8.6);pose.z=clamp(pose.z+(-Math.sin(pose.yaw)*s-Math.cos(pose.yaw)*f)*k,sim.aboard?-4.7:-8,sim.aboard?5:8);}
  }
  const t=sim.progress,frac=t*t*(3-2*t);city.position.z=-(sim.index+(sim.target-sim.index)*frac)*spacing;door.position.z=sim.moving?-4.1:-2.85;ramp.visible=!sim.moving;
  const x=sim.aboard?bus.position.x+pose.x:pose.x,y=sim.aboard?(sim.seated?1.55:2.30):1.75;camera.position.set(x,y,pose.z);camera.lookAt(x-Math.sin(pose.yaw)*Math.cos(pose.pitch),y+Math.sin(pose.pitch),pose.z-Math.cos(pose.yaw)*Math.cos(pose.pitch));
  $('stop').textContent=(sim.moving?'Next · '+sim.next.name:sim.stop.name);$('board').textContent=sim.aboard?'Exit bus':'Board';$('board').disabled=sim.moving;for(const id of ['sit','request','next','prev'])$(id).hidden=!sim.aboard;$('sit').textContent=sim.seated?'Stand':'Sit';$('request').textContent=sim.requested?'Stop requested':'Request stop';$('next').disabled=sim.moving||sim.index===line6.stops.length-1;$('prev').disabled=sim.moving||sim.index===0;$('hq').href=sim.stop.hqLink||'../../';status.textContent='Simulation · no live arrivals';r.render(scene,camera);
 });
}catch(e){status.textContent='Bus prototype unavailable on this device.';console.error(e);}
