import * as T from '../space/shared/three.module.js';
import {holdemSeatLayout,holdemDealerLayout,cardTargets,cardFlight,visualCards} from '../world/gameplay/poker-table-motion.mjs';
export function createHoldemVisual({scene,x,z,blocks}){
 const group=new T.Group();group.position.set(x,0,z);scene.add(group);
 const mat=new Map(),cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8);
 const material=color=>{if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,roughness:.74}));return mat.get(color);};
 function piece(parent,geo,color,a,b,c,w,h,d){const m=new T.Mesh(geo,material(color));m.position.set(a,b,c);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(p,col,a,b,c,w,h,d)=>piece(p,cube,col,a,b,c,w,h,d);
 function person(s,index,occupied,standing=false){
  const g=new T.Group();g.position.set(s.x,0,s.z);g.rotation.y=s.yaw;group.add(g);
  if(!standing){
   for(const a of [-.25,.25])for(const c of [-.25,.25])box(g,'#51443c',a,.24,c,.07,.48,.07);
   box(g,'#543e35',0,.48,0,.68,.12,.65);
   box(g,'#80584b',0,.8,.29,.68,.59,.12);
  }
  blocks.push([x+s.x-.63,x+s.x+.63,z+s.z-.63,z+s.z+.63]);
  if(!occupied)return null;
  const skin=['#a86d4e','#d5a07d','#80513a','#c28b69'][index],shirt=standing?'#f4eee1':['#536778','#806257','#4d6554'][index%3],y=standing?1.17:.84;
  box(g,'#33383d',0,standing?.47:.62,0,.42,standing?.94:.23,.30);
  box(g,shirt,0,y,0,.46,.49,.28);
  piece(g,ball,skin,0,y+.41,-.01,.16,.20,.15);
  piece(g,ball,'#302d29',0,y+.53,.013,.16,.08,.15);
  for(const a of [-.12,.12]){
   box(g,'#30343a',a,standing?.08:.16,standing?-.07:-.38,.17,.14,.28);
   if(!standing)box(g,'#33383d',a,.43,-.24,.16,.25,.43);
  }
  const arms=[];
  for(const a of [-.28,.28]){
   const arm=new T.Group();arm.position.set(a,y+.12,-.01);g.add(arm);
   box(arm,shirt,0,-.16,0,.13,.32,.13);
   box(arm,skin,0,-.28,-.15,.11,.11,.28);
   arms.push(arm);
  }
  if(standing)box(g,'#273b40',0,y+.04,-.147,.16,.33,.018);
  return arms;
 }
 holdemSeatLayout.forEach((s,i)=>person(s,i,i!==0));
 const arms=person(holdemDealerLayout,3,true,true);
 box(group,'#ded0b3',-.76,.989,-.56,.21,.045,.30);
 box(group,'#35505e',-.76,1.019,-.56,.20,.016,.29);
 const slots=cardTargets.map(target=>{
  const c=document.createElement('canvas');c.width=96;c.height=128;
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(.20,.28),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;mesh.visible=false;group.add(mesh);
  return {target,c,map,mesh,present:false,faceKey:'',delay:0,elapsed:1};
 });
 const dealer=new T.Mesh(new T.CylinderGeometry(.07,.07,.028,20),material('#e9d6a0'));dealer.visible=false;group.add(dealer);
 let reduced=Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),phase='ready';
 function paint(slot,face){
  const ctx=slot.c.getContext('2d');ctx.fillStyle=face?'#f7eedc':'#294c58';ctx.fillRect(0,0,96,128);
  ctx.strokeStyle='#b7a079';ctx.lineWidth=5;ctx.strokeRect(4,4,88,120);
  ctx.fillStyle=face?(['♥','♦'].includes(face.suit)?'#a32d39':'#223138'):'#c6c6a8';
  ctx.font='bold 35px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(face?.rank||'◇',48,43);ctx.fillText(face?.suit||'◇',48,91);slot.map.needsUpdate=true;
 }
 function show(s){
  const cards=visualCards(s);let order=0;
  for(let i=0;i<slots.length;i++){
   const slot=slots[i],v=cards[i],key=v.face?v.face.rank+v.face.suit:'back';
   if(!v.present){slot.present=false;slot.mesh.visible=false;slot.elapsed=1;continue;}
   const isNew=!slot.present;
   if(isNew){slot.present=true;slot.delay=order++*.065;slot.elapsed=0;}
   if(slot.faceKey!==key){paint(slot,v.face);slot.faceKey=key;}
  }
  if(Number.isInteger(s.dealer)&&s.dealer>=0&&s.dealer<4){const seat=holdemSeatLayout[s.dealer];dealer.position.set(seat.x*.48+.18,.99,seat.z*.39+.15);dealer.visible=true;}else dealer.visible=false;
  phase=s.phase||'ready';tick(0);
 }
 function tick(dt){
  let moving=false,count=0,gesture=0;
  for(const slot of slots){
   if(!slot.present)continue;count++;slot.elapsed+=Math.max(0,dt);
   const p=cardFlight(slot.target,slot.elapsed,slot.delay,reduced);
   slot.mesh.visible=p.visible;slot.mesh.position.set(p.x,p.y,p.z);slot.mesh.rotation.y=p.angle;
   if(!p.done){moving=true;gesture=Math.max(gesture,Math.sin(Math.PI*Math.max(0,Math.min(1,(slot.elapsed-slot.delay)/.42))));}
  }
  if(arms)for(const arm of arms)arm.rotation.x=moving&&!reduced?-.8*gesture:0;
  return {count,moving,phase};
 }
 return {show,tick,seat:{x,z:z+holdemSeatLayout[0].z,y:1.25,yaw:0}};
}
