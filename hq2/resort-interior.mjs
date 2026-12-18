import {createReelBank,createLobbyFigures} from './resort-reel-visual.mjs';
import {createBlackjackVisual,createRouletteVisual} from './casino-table-visual.mjs';
import {createHoldemVisual} from './poker-table-visual.mjs';
import * as T from '../space/shared/three.module.js';
import {resortReference,resortZones,resortBounds,resortClear} from './resort-directory.mjs';
import {gameNames} from '../world/gameplay/resort-games.mjs';
export function createResortInterior(venue=null){
 const scene=new T.Scene(),stations=[],blocks=[],materials=new Map(),cube=new T.BoxGeometry(1,1,1);let holdemVisual=null,blackjackVisual=null,rouletteVisual=null,reelBank=null,lobbyFigures=null;
 scene.background=new T.Color('#e3ded2');
 function material(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.69}));return materials.get(color);}
 function box(x,y,z,w,h,d,color,solid=false){
  const mesh=new T.Mesh(cube,material(color));mesh.scale.set(w,h,d);mesh.position.set(x,y,z);scene.add(mesh);
  if(solid)blocks.push([x-w/2-.28,x+w/2+.28,z-d/2-.28,z+d/2+.28]);return mesh;
 }
 function cylinder(x,y,z,r,h,color){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),material(color));m.position.set(x,y,z);scene.add(m);return m;}
 function sign(text,x,y,z,width,station=null,rotation=0){
  const c=document.createElement('canvas');c.width=768;c.height=144;const ctx=c.getContext('2d');ctx.fillStyle='#253b3b';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#f1e1bf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 44px system-ui';ctx.fillText(text,384,72,730);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(width,width*144/768),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);
  if(station){m.userData.harborStation=station;stations.push(m);}return m;
 }
 function reference(id,x,z,rotation=0,width=2.5,y=2.5){const ref=resortReference(id);return sign(ref.title,x,y,z,width,{...ref,description:ref.description+' Independent virtual concept; arrangement and dimensions are not the real resort.'},rotation);}
 function plant(x,z){cylinder(x,.26,z,.35,.52,'#9c7857');cylinder(x,.88,z,.06,.9,'#77624a');for(let i=0;i<5;i++){const m=new T.Mesh(new T.SphereGeometry(.38,8,6),material(i%2?'#6a8d58':'#4a734d'));m.position.set(x+Math.cos(i*2.4)*.27,1.36+i*.1,z+Math.sin(i*2.4)*.27);m.scale.set(.9,1.3,.85);scene.add(m);}blocks.push([x-.65,x+.65,z-.65,z+.65]);}
 function counter(x,z,w=3.0){box(x,.57,z,w,1.14,.86,'#635347',true);box(x,1.17,z,w+.12,.1,.97,'#d4c3a3');box(x-.6,1.38,z,.45,.36,.27,'#38494a');}
 function table(x,z){box(x,.41,z,.98,.82,.98,'#786a59',true);box(x,.86,z,1.1,.08,1.1,'#c0a681');for(const d of [-1,1]){box(x,.46,z+d*.83,.56,.12,.55,'#53706a',true);box(x,.82,z+d*1.06,.56,.62,.1,'#53706a',true);}}
 box(0,-.13,0,44,.26,60,'#b5ada0');
 box(0,.009,0,8,.018,59,'#e2d7c1');
 for(let z=-28;z<30;z+=4)box(0,.021,z,7.5,.008,.035,'#a9a18e');
 for(const x of [-21.8,21.8])box(x,4,0,.35,8,60,'#dfd8c8');
 for(const z of [-29.8,29.8])box(0,4,z,44,8,.35,'#dfd8c8');
 box(0,8.1,0,44,.2,60,'#c2bcb0');
 for(let z=-26;z<=26;z+=7){box(0,7.9,z,40,.22,.27,'#9b8765');box(0,7.75,z,7,.06,.25,'#fff0ce');}
 for(const a of resortZones){
  box(a.x,.012,a.z,a.w,.024,a.d,a.id==='conservatory'?'#adba9c':a.id==='market'?'#cbbca7':'#c5beb0');
 }
 sign(venue?venue.title.toUpperCase():'1AGE HARBOR RESORT · INDEPENDENT STUDY',0,4.7,28.9,12);
 sign('PUBLIC VENUE REFERENCES · NOT A SURVEY',0,3.55,28.8,9);
 if(!venue)sign('Return to arrival plaza',0,2.6,27,3.6,{id:'return',title:'Return to arrival plaza',target:'arrival'});
 else sign('Independent 1AGE free-play lounge',0,2.6,27,4.8,{id:'venue-info',title:'Venue reference',description:venue.name+' · '+venue.address+'. Original 1AGE concept, not an operator replica or affiliation. Return using the street exit control.',source:venue.source});
 if(!venue){
 // Five adjacent food counters with seating in front, open to the main concourse.
 const food=['bento','noodle','zizi','bread','harbor'];
 for(let i=0;i<food.length;i++){const z=-24+i*3.15;counter(-18.7,z,3.0);reference(food[i],-18.7,z+.62,0,2.7);box(-20.45,2.0,z,.12,3.9,2.65,'#9d8060');}
 reference('market',-7.3,-9.5,Math.PI/2,3.1,3.4);
 for(const z of [-21,-15,-9])table(-10.8,z);
 // Four open retail shops; partitions stop short of the concourse.
 const shops=['essentials','mcm','shyft','specs'];
 for(let i=0;i<shops.length;i++){
  const z=-7+i*6.0;
  if(i<3)box(15.9,1.65,z+3,9,.0+3.3,.13,'#a69b89',true);
  counter(18.6,z,2.7);reference(shops[i],9.0,z,Math.PI/2,3.1,3.15);
  box(19.9,1.2,z-1.75,.55,2.4,2,'#786b5d',true);
  for(let row=0;row<3;row++)for(let j=0;j<4;j++)box(19.51,.55+row*.55,z-2.35+j*.36,.26,.32,.27,['#657e73','#a98762','#cbbba0','#53636c'][j]);
  box(13.2,.49,z,1.4,.98,1.1,'#c3ac88',true);
  for(const dx of [-.36,.36])box(13.2+dx,1.14,z,.42,.31,.48,i===2?'#858d83':'#92765e');
 }
 // Open public garden, perimeter walking space, no replicated exhibit.
 reference('conservatory',0,-13,0,4.3,3.2);
 for(const x of [-2.8,2.8])for(const z of [-24,-19])plant(x,z);
 cylinder(0,.32,-23,1.15,.64,'#a29a84');cylinder(0,.65,-23,.94,.07,'#6e9590');blocks.push([-1.44,1.44,-24.44,-21.56]);
 // Hotel reception, wellness and theater public lobby concepts.
 counter(-14,22,5);reference('hotel',-10,20,0,3.6);
 sign('Hotel elevators',-5,2.4,22,3,{title:'Hotel elevators',target:'hotelLift',description:'Original guest-floor preview; no actual reservations.'});
 box(-18,.52,18,2.5,1.04,.95,'#5c716a',true);plant(-19,24);
 // Small original reception details; kept away from the aisle and Draw approach.
 box(-14,1.30,22,.18,.15,.22,'#c6aa76');
 box(-12.6,1.28,22,.4,.10,.25,'#e4d5be');
 box(-20.4,.46,21,1.35,.92,.78,'#5c716a',true);
 box(-20.4,.91,21,1.4,.08,.82,'#beaa89');
 box(-17,2.10,29.5,5.8,2.3,.15,'#9c8468');
 for(let i=0;i<3;i++)box(-18.8+i*1.8,2.10,29.38,1.45,1.68,.08,['#536b70','#a68d6d','#63786f'][i]);
 counter(15,23,4);reference('wellness',10,20,Math.PI/2,3.6);
 box(18,.54,18,3,1.08,.85,'#75877a',true);plant(20,24);
 reference('theater',10,-17,Math.PI/2,3.8);counter(17,-22,4.5);box(18.7,2.2,-27,3.8,4.4,.22,'#6c5b52',true);
 for(const z of [-24,-18])box(13,.48,z,2.0,.96,.8,'#8a5b4a',true);
 }else{
  // Original surroundings, independent from the MGM tenant list and room plan.
  for(const z of [-23,-16,-9])table(-13,z);
  for(const z of [-23,-15,-7]){counter(16,z,3.4);box(19,2,z,.14,3.7,3.5,venue.palette.wall);}
  for(const z of [14,21]){box(15,.48,z,3,.96,.88,venue.palette.lounge,true);table(11,z);}
  for(const [x,z] of [[-19,24],[19,26],[-19,-26],[19,-26]])plant(x,z);
  counter(-14,22,5);
  sign('Guest information · original concept',-10,2.5,20,3.4,{id:'guest-info',title:'Guest information',description:'Independent virtual public lounge. No reservations, payments or actual services.',source:venue.source});
  sign('Lounge',11,2.9,12,3);
  sign('Public concourse',0,3.2,-16,4);
 }
 // Original playable gaming lounge. All stations are free entertainment only.
 if(!venue)reference('gaming',-7.5,2,Math.PI/2,3.6);
 else sign('Free-play gaming lounge',-7.5,3.4,2,3.6,{id:'gaming',title:'Free-play gaming lounge',description:'Seven shared 1AGE game formats. No stakes or prizes.'},Math.PI/2);
 function gameStation(kind,x,z){
  const station=sign('Play '+gameNames[kind],x,1.68,z,2.1);
  station.userData.resortGame=kind;stations.push(station);
  return station;
 }
 // Original low-profile carpet and warm decorative light fixtures, no added walking obstacles.
 box(-13.6,.035,4.4,12.6,.012,22.6,venue?.palette.carpet||'#6a4a48');
 for(const x of [-19.65,-7.55])box(x,.044,4.4,.09,.005,22.2,venue?.palette.trim||'#c4a375');
 for(const z of [-6.55,15.35])box(-13.6,.044,z,12.2,.005,.09,venue?.palette.trim||'#c4a375');
 for(const z of [-2,4,10,15]){
  box(-13.6,7.13,z,.07,1.5,.07,'#8b7657');
  box(-13.6,6.34,z,2.5,.16,.52,'#9a7b51');
  box(-13.6,6.24,z,2.27,.04,.41,'#f4dbab');
 }
 // Tables face the aisle, preserving space between the furnishings.
 box(-12.8,.45,-1.8,2.9,.9,1.4,'#675b50',true);box(-12.8,.95,-1.8,3.0,.10,1.5,'#31694f');
 blackjackVisual=createBlackjackVisual({scene,x:-12.8,z:-1.8,blocks});
 const blackjackStation=gameStation('blackjack',-12.8,-.65);blackjackStation.userData.showBlackjack=blackjackVisual.show;blackjackStation.userData.resortSeat=blackjackVisual.seat;
 box(-12.8,.45,4.4,2.9,.9,1.5,'#675b50',true);box(-12.8,.95,4.4,3.0,.10,1.6,'#31694f');
 rouletteVisual=createRouletteVisual({scene,x:-13.5,z:4.4});
 const rouletteStation=gameStation('roulette',-12.8,5.6);rouletteStation.userData.showRoulette=rouletteVisual.show;
 reelBank=createReelBank({scene,blocks});
 for(const [i,cabinet] of reelBank.cabinets.entries()){
  const station=sign('Play '+gameNames.reels,-16.25,1.68,[-2,0,2,4][i],1.55,null,Math.PI/2);
  station.userData.resortGame='reels';station.userData.resortSeat=cabinet.seat;station.userData.showReels=cabinet.show;station.userData.reelId=cabinet.id;stations.push(station);
 }
 // Original poker tables with persistent community-card display in the room.
 function pokerTable(kind,x,z){
  box(x,.43,z,3.0,.86,1.7,'#5a493d',true);box(x,.9,z,3.12,.12,1.82,'#376650');
  box(x,.97,z-.80,3.0,.06,.12,'#9b7955');
  const station=gameStation(kind,x,z+1.15);
  if(kind==='holdem'){
   holdemVisual=createHoldemVisual({scene,x,z,blocks});station.userData.showPoker=holdemVisual.show;station.userData.resortSeat=holdemVisual.seat;return;
  }
  const cards=[];
  const count=kind==='stud'?7:5;
  for(let i=0;i<count;i++){
   const c=document.createElement('canvas');c.width=128;c.height=176;
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(.29,.40),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(x+(i-(count-1)/2)*.37,.98,z);scene.add(m);cards.push({c,map});
  }
  station.userData.showPoker=s=>{
   const visible=kind==='draw'||kind==='stud'?(s.phase==='showdown'?s.hands?.player.cards||[]:s.opponent||[]):s.board||[];
   for(let i=0;i<count;i++){
    const {c,map}=cards[i],ctx=c.getContext('2d'),v=visible[i];ctx.fillStyle=v?'#f0e8da':'#294c58';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#ac9777';ctx.lineWidth=6;ctx.strokeRect(4,4,120,168);ctx.fillStyle=v?(['♥','♦'].includes(v.suit)?'#a62f38':'#24353c'):'#c7cbbd';ctx.font='bold 48px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(v?v.rank:'•',64,63);ctx.fillText(v?v.suit:'•',64,123);map.needsUpdate=true;
   }
  };
  station.userData.showPoker({board:[]});
 }
 // Place new tables south of existing games; preserve the validated blackjack path.
 pokerTable('holdem',-12.6,10.1);
 pokerTable('omaha',-18.0,10.1);
 pokerTable('draw',-10.5,15.5);
 pokerTable('stud',-15.0,15.5);
 sign('POKER · FREE TABLE PRACTICE',-13.8,3.1,12.5,5.4);
 sign('FREE PLAY · NO STAKES OR PRIZES',-10.0,3.1,8.0,4.7);
 if(!venue)lobbyFigures=createLobbyFigures(scene,blocks);
 scene.add(new T.HemisphereLight('#fff8e7','#8a918b',2.3));const light=new T.DirectionalLight('#fff1d8',1.65);light.position.set(-10,24,15);scene.add(light);
 return {scene,stations,spawn:25,tickResort:dt=>{lobbyFigures?.tick(dt);return {...holdemVisual?.tick(dt),blackjack:blackjackVisual?.tick(dt),roulette:rouletteVisual?.tick(dt),reels:reelBank?.tick(dt)};},clear:(x,z)=>resortClear(x,z,blocks),harborZone:'resort',casinoVenue:venue?.id||'mgm-national-harbor',weatherExterior:null,trafficLabel:venue?'Separate original casino concept':'Independent public resort concept'};
}
