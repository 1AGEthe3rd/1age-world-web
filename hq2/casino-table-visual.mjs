import * as T from '../space/shared/three.module.js';
import {wheelOrder,wheelColor} from '../world/gameplay/resort-games.mjs';
import {roulettePose,blackjackCardTargets,blackjackFlight} from '../world/gameplay/casino-motion.mjs';
const reducedMotion=()=>Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
function kit(scene,x,z){
 const group=new T.Group();group.position.set(x,0,z);scene.add(group);
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),materials=new Map();
 const mat=color=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.7}));return materials.get(color);};
 function box(parent,color,x,y,z,w,h,d){const m=new T.Mesh(cube,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 function ball(parent,color,x,y,z,w,h,d){const m=new T.Mesh(sphere,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 function cyl(parent,color,x,y,z,r,h){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,48),mat(color));m.position.set(x,y,z);parent.add(m);return m;}
 return {group,box,ball,cyl};
}
export function createBlackjackVisual({scene,x,z,blocks}){
 const {group,box,ball}=kit(scene,x,z);
 const chair=new T.Group();chair.position.set(0,0,1.25);group.add(chair);
 for(const a of [-.23,.23])for(const b of [-.23,.23])box(chair,'#59473a',a,.23,b,.07,.46,.07);
 box(chair,'#4f3833',0,.49,0,.62,.13,.62);box(chair,'#81594e',0,.81,.27,.62,.56,.12);
 blocks.push([x-.54,x+.54,z+.82,z+1.73]);
 const dealer=new T.Group();dealer.position.set(0,0,-1.35);dealer.rotation.y=Math.PI;group.add(dealer);
 blocks.push([x-.48,x+.48,z-1.8,z-.87]);
 box(dealer,'#34383e',0,.47,0,.42,.94,.29);box(dealer,'#e9dfce',0,1.17,0,.48,.5,.28);
 box(dealer,'#34504c',0,1.17,-.15,.19,.36,.018);
 ball(dealer,'#b48260',0,1.58,0,.16,.20,.15);ball(dealer,'#3b312b',0,1.70,.015,.16,.08,.15);
 const arms=[];
 for(const a of [-.29,.29]){const arm=new T.Group();arm.position.set(a,1.31,0);dealer.add(arm);box(arm,'#e9dfce',0,-.16,0,.14,.32,.14);box(arm,'#b48260',0,-.27,-.15,.12,.12,.28);arms.push(arm);}
 box(group,'#ddcbb0',1.13,1.025,-.31,.23,.05,.28);box(group,'#345061',1.13,1.06,-.31,.22,.022,.27);
 const slots=new Map();let phase='ready';
 function slotFor(id){
  if(slots.has(id))return slots.get(id);
  const canvas=document.createElement('canvas');canvas.width=80;canvas.height=112;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(.17,.23),new T.MeshBasicMaterial({map,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.visible=false;group.add(mesh);
  const slot={canvas,map,mesh,key:'',present:false,elapsed:0,delay:0,target:null};slots.set(id,slot);return slot;
 }
 function paint(slot,face){
  const ctx=slot.canvas.getContext('2d');ctx.fillStyle=face?'#f7eedc':'#284b59';ctx.fillRect(0,0,80,112);
  ctx.lineWidth=4;ctx.strokeStyle='#b7a079';ctx.strokeRect(3,3,74,106);
  ctx.fillStyle=face?(['♥','♦'].includes(face.suit)?'#a32d39':'#223138'):'#c8c4ac';
  ctx.font='bold 30px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(face?.rank||'◇',40,36);ctx.fillText(face?.suit||'◇',40,78);slot.map.needsUpdate=true;
 }
 function show(s){
  const targets=blackjackCardTargets(s),ids=new Set(targets.map(v=>v.id));let order=0;
  // A new hand can start from a finished hand of identical size: replay all cards.
  const reset=s.phase==='ready'||phase==='finished'&&s.phase!=='ready'&&s.dealer.length===2&&s.player.length===2;
  for(const [id,slot] of slots)if(!ids.has(id)||reset){slot.present=false;slot.mesh.visible=false;}
  for(const target of targets){
   const slot=slotFor(target.id),key=target.face?target.face.rank+target.face.suit:'back';slot.target=target;
   if(!slot.present){slot.present=true;slot.elapsed=0;slot.delay=order++*.07;}
   if(slot.key!==key){paint(slot,target.face);slot.key=key;}
  }
  phase=s.phase;tick(0);
 }
 function tick(dt){
  let count=0,moving=false,gesture=0;
  for(const slot of slots.values()){
   if(!slot.present)continue;count++;slot.elapsed+=Math.max(0,dt);
   const p=blackjackFlight(slot.target,slot.elapsed,slot.delay,reducedMotion());slot.mesh.visible=p.visible;slot.mesh.position.set(p.x,p.y,p.z);
   if(!p.done){moving=true;gesture=Math.max(gesture,Math.sin(Math.PI*Math.max(0,Math.min(1,(slot.elapsed-slot.delay)/.38))));}
  }
  for(const a of arms)a.rotation.x=-.8*gesture;
  return {count,moving,phase};
 }
 return {show,tick,seat:{x,z:z+1.25,y:1.25,yaw:0}};
}
export function createRouletteVisual({scene,x,z}){
 const {group,box,ball,cyl}=kit(scene,x,z);
 cyl(group,'#684b3b',0,1.07,0,.63,.18);
 cyl(group,'#c6a26b',0,1.15,0,.59,.08);
 const rotor=new T.Group();group.add(rotor);
 const c=document.createElement('canvas');c.width=1024;c.height=1024;const ctx=c.getContext('2d');
 const step=2*Math.PI/wheelOrder.length;
 for(const [i,n] of wheelOrder.entries()){
  const a=i*step;ctx.beginPath();ctx.moveTo(512,512);ctx.arc(512,512,501,a-step/2,a+step/2);ctx.closePath();
  ctx.fillStyle={red:'#a43a40',black:'#292f32',green:'#286b4a'}[wheelColor(n)];ctx.fill();ctx.strokeStyle='#c5a56a';ctx.lineWidth=3;ctx.stroke();
  ctx.save();ctx.translate(512+414*Math.cos(a),512+414*Math.sin(a));ctx.rotate(a+Math.PI/2);ctx.fillStyle='#f7ead4';ctx.font='bold 29px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),0,0);ctx.restore();
 }
 ctx.beginPath();ctx.arc(512,512,280,0,2*Math.PI);ctx.fillStyle='#71503b';ctx.fill();ctx.strokeStyle='#d0ad69';ctx.lineWidth=15;ctx.stroke();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const disc=new T.Mesh(new T.CircleGeometry(.53,96),new T.MeshBasicMaterial({map}));disc.rotation.x=-Math.PI/2;disc.position.y=1.197;rotor.add(disc);
 cyl(rotor,'#bba16b',0,1.245,0,.055,.1);
 const marble=ball(group,'#f8f1df',0,1.24,0,.035,.035,.035);marble.visible=false;
 let index=null,elapsed=0,number=null;
 function show(r){if(!r||wheelOrder[r.index]!==r.number)return false;index=r.index;number=r.number;elapsed=0;tick(0);return true;}
 function tick(dt){
  if(index===null)return {moving:false,number:null};
  elapsed+=Math.max(0,dt);const p=roulettePose(index,elapsed,reducedMotion());
  rotor.rotation.y=-p.rotor;
  // CircleGeometry texture +x right, +y top; rotated plane maps texture down to +z.
  const a=p.angle+p.rotor;marble.visible=true;marble.position.set(Math.cos(a)*p.radius,p.height+.035,Math.sin(a)*p.radius);
  return {moving:!p.done,number:p.done?number:null};
 }
 return {show,tick};
}
