import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {createSidewalkNetwork} from './sidewalk-network.mjs';
const $=id=>document.getElementById(id),status=$('status');
const scene=new T.Scene();scene.background=new T.Color(0xb7cdd6);scene.fog=new T.Fog(0xb7cdd6,100,1200);
const camera=new T.PerspectiveCamera(65,1,.08,12000);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('district').append(renderer.domElement);
const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Source sidewalk walking review');
scene.add(new T.HemisphereLight(0xffffff,0x8b917d,2));
const root=new T.Group();scene.add(root);
let network=null,seeds=[],position=null,walking=false,yaw=0,pitch=0,input=emptyInput(),last=0,blocked=false;
const keys=new Set();
const pointerState={id:null,x:0,y:0};
function clear(){for(const m of [...root.children]){root.remove(m);m.geometry.dispose();m.material.dispose();}network=null;seeds=[];position=null;walking=false;keys.clear();input=emptyInput();$('start').disabled=true;$('overview').disabled=true;$('seed').replaceChildren(new Option('No review positions',''));}
function addSurface(rows,color,y){
 const positions=[];
 for(const row of rows)for(const poly of row.polygons){
  const rings=poly.map(r=>r.map(p=>new T.Vector2(p[0],-p[1])));
  const shape=new T.Shape(rings[0]);for(const ring of rings.slice(1))shape.holes.push(new T.Path(ring));
  const g=new T.ShapeGeometry(shape),v=g.getAttribute('position'),idx=g.getIndex();
  for(let i=0;i<(idx?idx.count:v.count);i++){const j=idx?idx.getX(i):i;positions.push(v.getX(j),y,-v.getY(j));}g.dispose();
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 root.add(new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide})));
}
function outlines(rows,color,y){
 const v=[];for(const r of rows)for(const poly of r.polygons)for(const ring of poly)for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i];v.push(a[0],y,a[1],b[0],y,b[1]);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));root.add(new T.LineSegments(geo,new T.LineBasicMaterial({color})));
}
function markers(rows,color){
 const v=rows.map(r=>new T.Vector3(r.point[0],.18,r.point[1]));
 root.add(new T.Points(new T.BufferGeometry().setFromPoints(v),new T.PointsMaterial({color,size:5,sizeAttenuation:false})));
}
function overview(){
 walking=false;keys.clear();input=emptyInput();
 const b=new T.Box3().setFromObject(root);if(b.isEmpty()){camera.position.set(0,30,20);camera.lookAt(0,0,0);return;}
 const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
 const d=Math.max(50,size.z,size.x/Math.max(.25,camera.aspect))*1.35;
 camera.position.set(center.x,d,center.z+d*.15);camera.lookAt(center);
 status.textContent='Overview · '+seeds.length+' review start candidates. No validated end-to-end route.';
}
function load(data){
 clear();network=createSidewalkNetwork(data);
 addSurface(data.layers.sidewalks.records,0x9ebcaa,.025);
 outlines(data.layers.buildings.records,0x736c59,.06);
 addSurface(data.layers.buildings.records,0xaca18a,.04);
 markers(data.stations,0xe5bc32);
 if(data.layers.crossings)markers(data.layers.crossings.records,0xf09587);
 if(data.layers.trees)markers(data.layers.trees.records,0x4a8154);
 // Start positions derived from source planning line midpoints, not street entrances.
 const mlk=data.layers.pedestrian.records.filter(r=>/\bMLK\b|\bKING\b/i.test(String(r.street??'')));
 const sorted=[...mlk].sort((a,b)=>a.id-b.id);
 for(const row of sorted){
  const path=row.paths[0];if(!path?.length)continue;
  const a=path[Math.floor(path.length/2)],candidate=network.seedNear(a,30);
  if(candidate&&seeds.every(s=>Math.hypot(s.point[0]-candidate.point[0],s.point[1]-candidate.point[1])>75)){
   seeds.push({...candidate,label:'MLK planning reference '+row.id});if(seeds.length>=6)break;
  }
 }
 for(const s of data.stations){const candidate=network.seedNear(s.point,30);if(candidate)seeds.push({...candidate,label:s.name+' · '+s.direction+' review point'});}
 $('seed').replaceChildren(new Option('Choose review start',''));seeds.forEach((s,i)=>$('seed').add(new Option(s.label,String(i))));
 $('start').disabled=!seeds.length;$('overview').disabled=false;overview();
}
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>70e6)throw Error('Review file too large');load(JSON.parse(await f.text()));}catch(err){clear();status.textContent='Unable to load: '+err.message;}};
$('start').onclick=()=>{
 const s=$('seed').value===''?null:seeds[Number($('seed').value)];
 if(!s||!network.contains(s.point))return;
 position=[...s.point];walking=true;blocked=false;yaw=0;pitch=-.15;keys.clear();input=emptyInput();$('panel').open=false;
 status.textContent='Walking review · mapped sidewalk only. Gaps and buildings block movement.';
 canvas.focus({preventScroll:true});
};
$('overview').onclick=overview;
subscribeInput(v=>input=v);
addEventListener('keydown',e=>{if(!walking||e.target?.matches('input,select,button,a,summary'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();input=emptyInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();input=emptyInput();}});
canvas.addEventListener('pointerdown',e=>{if(!walking||e.button!==0)return;pointerState.id=e.pointerId;pointerState.x=e.clientX;pointerState.y=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!walking||pointerState.id!==e.pointerId)return;yaw-=(e.clientX-pointerState.x)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-pointerState.y)*.004,-1.2,1.2);pointerState.x=e.clientX;pointerState.y=e.clientY;});
canvas.addEventListener('lostpointercapture',()=>pointerState.id=null);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(network&&!walking)overview();}
resize();addEventListener('resize',resize);
camera.position.set(0,30,20);camera.lookAt(0,0,0);
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
 if(walking&&network&&position){
  if(!document.hidden){
   yaw-=input.look.x*dt*1.8;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.4,-1.2,1.2);
   const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
   const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
   if(Math.hypot(x,z)>.01){
    const d=2.2*dt/Math.max(1,Math.hypot(x,z)),step=network.step(position,d*(x*Math.cos(yaw)+z*Math.sin(yaw)),d*(z*Math.cos(yaw)-x*Math.sin(yaw)));
    position=step.point;if(blocked===step.moved){blocked=!step.moved;status.textContent=blocked?'Boundary · no mapped sidewalk or building obstruction.':'Walking review · mapped sidewalk only.';}
   }
  }
  camera.position.set(position[0],1.65,position[1]);camera.rotation.set(pitch,yaw,0,'YXZ');
 }
 renderer.render(scene,camera);
});
