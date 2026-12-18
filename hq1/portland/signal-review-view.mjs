import * as T from '../../space/shared/three.module.js';
import {createTrafficLab} from '../../world/gameplay/intersection-lab.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),scene=new T.Scene();scene.background=new T.Color(0x23363d);scene.add(new T.HemisphereLight(0xe8f5ff,0x786e60,2.1));
const light=new T.DirectionalLight(0xffe8cf,2);light.position.set(10,40,20);scene.add(light);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,1,.1,200000),root=new T.Group(),mapRoot=new T.Group();scene.add(root,mapRoot);
const lab=createTrafficLab(T),target=new T.Vector3();let mode='demo',data=null,distance=140,last=0,seconds=0;
// Same shared controller and renderer as HQ2; never tied to unverified Portland signal nodes.
function tick(dt){
 lab.trafficTick(dt);
 const s=lab.simulation,queued=s.cars.filter(c=>c.speed<.15&&c.s<0).length;
 $('status').textContent='SIMULATION ONLY · 12 production-model vehicles · E/W '+s.controller.phase('x')+' / N/S '+s.controller.phase('z')+' · queued '+queued+' · no player driving, turns or pedestrian release.';
}
function draw(){camera.position.set(target.x,distance,target.z+distance*(mode==='demo'?.65:.001));camera.lookAt(target);renderer.render(mode==='demo'?lab.scene:scene,camera);}
function fit(){target.set(0,0,0);if(mode==='map'){const b=new T.Box3().setFromObject(mapRoot);if(!b.isEmpty()){b.getCenter(target);const size=b.getSize(new T.Vector3());distance=Math.max(100,size.z,size.x/Math.max(.2,camera.aspect))*1.4;}}else{target.set(0,0,0);distance=145;}draw();}
function setMode(v){mode=v;root.visible=v==='demo';mapRoot.visible=v==='map';if(v==='demo')tick(0);if(v==='map')$('status').textContent=data.records.length+' source signal asset points · physical heads and phase control unverified.';fit();}
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>20e6)throw Error('File too large');const d=JSON.parse(await f.text());if(d.type!=='HQ1SignalInventoryReview'||d.version!==1||d.reviewOnly!==true||d.projection!=='EPSG:32610'||!Array.isArray(d.records)||d.records.length>10000||d.records.some(r=>r.controlEnabled!==false||!Array.isArray(r.point)||r.point.length!==2||!r.point.every(Number.isFinite)))throw Error('Invalid signal inventory');for(const m of [...mapRoot.children]){m.geometry.dispose();m.material.dispose();mapRoot.remove(m);}mapRoot.add(new T.Points(new T.BufferGeometry().setFromPoints(d.records.map(r=>new T.Vector3(r.point[0],0,r.point[1]))),new T.PointsMaterial({color:0xf3cc70,size:6,sizeAttenuation:false})));data=d;$('map').disabled=false;setMode('map');}catch(err){$('status').textContent='Inventory unavailable: '+err.message;}};
$('map').onclick=()=>setMode('map');$('demo').onclick=()=>setMode('demo');$('fit').onclick=fit;
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();fit();}
new ResizeObserver(resize).observe(stage);resize();setMode('demo');renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;if(mode==='demo')tick(dt);draw();});
