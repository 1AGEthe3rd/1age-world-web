import * as T from '../space/shared/three.module.js';
import {reelSymbols} from '../world/gameplay/resort-games.mjs';
import {reelFrame} from '../world/gameplay/reel-motion.mjs';
const palette={Cherry:'#a53349',Bell:'#a87923',Star:'#c68d2f',Diamond:'#237a9d',Seven:'#8c4c88',Lemon:'#9c8a27'};
const glyph={Cherry:'●●',Bell:'♧',Star:'★',Diamond:'◆',Seven:'7',Lemon:'⬭'};
export function createReelBank({scene,blocks,x=-18.2,zs=[-2,0,2,4]}){
 const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8),materials=new Map();
 function mat(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65}));return materials.get(color);}
 function mesh(parent,geometry,color,x,y,z,w,h,d){const m=new T.Mesh(geometry,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(...args)=>mesh(args[0],cube,...args.slice(1));
 function cabinet(z,index){
  const root=new T.Group();root.position.set(x,0,z);root.rotation.y=Math.PI/2;scene.add(root);
  // Local front is +z, facing the central aisle.
  box(root,'#353d42',0,1.08,0,.91,2.16,.84);
  box(root,'#a38358',0,1.57,.435,.83,.69,.04);
  box(root,'#20383d',0,1.94,.441,.77,.19,.035);
  box(root,'#b18a58',0,1.01,.58,.84,.09,.37);
  box(root,'#46636b',-.16,1.07,.62,.22,.04,.16);
  const button=mesh(root,ball,'#d7b36d',.26,1.084,.62,.09,.036,.09);
  box(root,'#7a6250',0,.19,.45,.74,.11,.08);
  const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.76,.53),new T.MeshBasicMaterial({map}));screen.position.set(0,1.57,.465);root.add(screen);
  const marquee=document.createElement('canvas');marquee.width=512;marquee.height=128;const mc=marquee.getContext('2d');mc.fillStyle='#20383d';mc.fillRect(0,0,512,128);mc.fillStyle='#f0d9a7';mc.font='bold 34px system-ui';mc.textAlign='center';mc.textBaseline='middle';mc.fillText('1AGE · REEL MATCH '+(index+1),256,64,480);
  const mt=new T.CanvasTexture(marquee);mt.colorSpace=T.SRGBColorSpace;const label=new T.Mesh(new T.PlaneGeometry(.76,.19),new T.MeshBasicMaterial({map:mt}));label.position.set(0,1.94,.465);root.add(label);
  // Seat and cabinet collision, with approach from the aisle.
  box(root,'#54413a',0,.25,1.48,.08,.50,.08);
  box(root,'#765750',0,.52,1.48,.58,.13,.55);
  box(root,'#72544b',0,.81,1.72,.58,.48,.10);
  blocks.push([x-.70,x+.71,z-.73,z+.73],[x+1.13,x+1.85,z-.55,z+.55]);
  let symbols=null,elapsed=0,result='',moving=false,last='';
  function paint(frames){
   const key=frames.map(f=>f.symbol+':'+Math.round(f.offset*10)).join('|');if(key===last)return;last=key;
   ctx.fillStyle='#192b30';ctx.fillRect(0,0,768,384);
   for(let i=0;i<3;i++){
    const f=frames[i],left=18+i*250;
    ctx.save();ctx.beginPath();ctx.rect(left,20,232,344);ctx.clip();ctx.fillStyle='#f2e8d7';ctx.fillRect(left,20,232,344);
    const base=190-f.offset*255;
    function symbol(s,y){ctx.fillStyle=palette[s]||'#76827d';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 90px system-ui';ctx.fillText(glyph[s]||'◇',left+116,y-28);ctx.font='bold 30px system-ui';ctx.fillText(s||'Ready',left+116,y+56);}
    symbol(f.symbol,base);if(!f.done){const next=(reelSymbols.indexOf(f.symbol)+1)%reelSymbols.length;symbol(reelSymbols[next],base+255);}
    ctx.restore();ctx.strokeStyle='#b69661';ctx.lineWidth=8;ctx.strokeRect(left,20,232,344);
   }
   map.needsUpdate=true;
  }
  paint(Array.from({length:3},()=>({symbol:'',offset:0,done:true})));
  function show(r){if(!r||!Array.isArray(r.symbols)||r.symbols.length!==3||r.symbols.some(s=>!reelSymbols.includes(s)))return false;symbols=[...r.symbols];result=r.result;elapsed=0;moving=true;tick(0);return true;}
  function tick(dt){if(!symbols)return {moving:false,symbols:[],result:''};elapsed+=Math.max(0,dt);
   const f=reelFrame(symbols,elapsed,Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
   moving=f.some(v=>!v.done);paint(f);button.scale.y=moving?.022:.036;
   return {moving,symbols:moving?[]:[...symbols],result:moving?'':result};
  }
  return {id:index+1,show,tick,seat:{x:x+1.48,z,y:1.24,yaw:Math.PI/2}};
 }
 const cabinets=zs.map(cabinet);
 return {cabinets,tick:dt=>cabinets.map(c=>({id:c.id,...c.tick(dt)}))};
}
// Quiet original lobby figures, confined to fixed positions and outside game walking routes.
export function createLobbyFigures(scene,blocks){
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),figures=[];
 function figure(x,z,yaw,shirt,skin,index){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);
  function part(parent,geo,color,x,y,z,w,h,d){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.8}));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
  for(const a of [-.13,.13]){part(g,cube,'#33383f',a,.44,0,.19,.85,.22);part(g,cube,'#302e2b',a,.08,-.04,.19,.14,.34);}
  part(g,cube,shirt,0,1.10,0,.46,.50,.29);
  for(const a of [-.29,.29]){part(g,cube,shirt,a,1.08,0,.13,.43,.15);part(g,cube,skin,a,.81,0,.11,.15,.12);}
  const head=new T.Group();head.position.y=1.51;g.add(head);part(head,sphere,skin,0,0,0,.16,.20,.15);part(head,sphere,'#38332e',0,.13,.017,.16,.08,.15);
  blocks.push([x-.53,x+.53,z-.53,z+.53]);figures.push({head,index});
 }
 figure(-16.7,22.8,0,'#4c6870','#b48160',0);
 figure(-19.3,20.0,Math.PI/2,'#82705e','#86563f',1);
 figure(17.5,24.8,Math.PI,'#526b59','#d09c77',2);
 let time=0;
 return {tick(dt){time+=Math.max(0,dt);const reduced=Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);for(const f of figures)f.head.rotation.y=reduced?0:.16*Math.sin(time*.6+f.index*2);}};
}
