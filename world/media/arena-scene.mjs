import {seats} from './arena-model.mjs';
// Independently created, stylized compact arena shell; not an exact replica.
export function buildArenaScenes(T,{accent='#9b2539',facade='oval',sports=['basketball']}={}){
 const plaza=new T.Scene(),hall=new T.Scene(),unit=new T.BoxGeometry(1,1,1),mats=new Map();
 function mat(color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.65}));return mats.get(color);}
 function box(parent,x,y,z,w,h,d,color){
  const m=new T.Mesh(unit,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function ellipse(parent,radius,height,xScale,zScale,y,color){
  const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,height,64),mat(color));mesh.scale.set(xScale,1,zScale);mesh.position.y=y;parent.add(mesh);return mesh;
 }
 function lighting(s,sky){
  s.background=new T.Color(sky);const ambient=new T.HemisphereLight('#f1f5ff','#7e7772',2.2);s.add(ambient);
  const sun=new T.DirectionalLight('#fff1da',2.4);sun.position.set(-30,40,25);s.add(sun);return {sun,ambient};
 }
 const plazaLights=lighting(plaza,'#9ebacf');lighting(hall,'#131a23');
 box(plaza,0,-.15,30,52,.3,24,'#8c9393');
 box(plaza,0,-.12,41,54,.24,5,'#353b40');
 if(facade==='urban'){
  // Original, independently designed downtown arena frontage; not a surveyed or affiliated replica.
  box(plaza,0,6.8,0,48,13.6,43,'#a9aaa5');
  box(plaza,0,13.9,0,49,.7,44,'#58656a');
  box(plaza,0,14.35,0,46,.18,42,'#c6c4b9');
  box(plaza,0,5.0,21.58,48,.42,.55,'#626e70');
  box(plaza,0,10.55,21.62,48,.34,.55,accent);
  box(plaza,0,12.85,21.62,48,.22,.55,'#d2cfc4');
  // Recessed upper and lower window bays with stone piers and visible mullions.
  for(const y of [7.45,10.0]){
   for(let x=-20;x<=20;x+=5.7){
    box(plaza,x,y,21.83,4.45,2.15,.16,'#263e4b');
    box(plaza,x,y,21.94,4.12,1.84,.08,'#718d98');
    box(plaza,x,y,22.01,.12,2.05,.12,'#d5d1c5');
    box(plaza,x-2.05,y,22.01,.10,2.05,.12,'#d5d1c5');
    box(plaza,x+2.05,y,22.01,.10,2.05,.12,'#d5d1c5');
    box(plaza,x,y-1.0,22.01,4.2,.10,.12,'#d5d1c5');
    box(plaza,x,y+1.0,22.01,4.2,.10,.12,'#d5d1c5');
   }
  }
  // Tall glazed entrance, framed doors, canopy and broad public steps.
  box(plaza,0,2.65,21.88,12.4,4.8,.25,'#344d5a');
  box(plaza,0,2.55,22.06,10.9,4.2,.12,'#79929a');
  for(const x of [-5.1,-3.4,-1.7,0,1.7,3.4,5.1])box(plaza,x,2.5,22.16,.10,4.0,.16,'#d5d1c5');
  box(plaza,0,4.75,22.25,13.8,.34,2.5,accent);
  box(plaza,0,4.45,23.42,13.8,.16,.18,'#d7d2c5');
  for(let step=0;step<4;step++)box(plaza,0,.12+step*.12,25.2-step*.78,14,.24,1.35,'#b9b9b2');
  for(const x of [-23,-17,-11,-5,5,11,17,23]){
   box(plaza,x,7.8,22.04,.28,10.8,.34,'#d1cec3');
   box(plaza,x,13.55,22.02,.62,.32,.42,'#59676b');
  }
  for(const side of [-1,1])for(let z=-18;z<19;z+=4){
   box(plaza,side*24.12,8,z,.16,3.1,3.5,'#526a75');
   box(plaza,side*24.2,6.1,z,.18,.14,3.5,'#c8c5bb');
  }
  // A restrained, readable location sign: original text panel, no team or sponsor marks.
  if(typeof document!=='undefined'){
   const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=128;
   const signContext=signCanvas.getContext('2d');signContext.fillStyle='#152a35';signContext.fillRect(0,0,1024,128);
   signContext.fillStyle='#e7e3d8';signContext.font='600 46px system-ui';signContext.textAlign='center';signContext.textBaseline='middle';
   signContext.fillText('WASHINGTON ARENA  ·  1AGE VIRTUAL REVIEW',512,64,980);
   const signTexture=new T.CanvasTexture(signCanvas);signTexture.colorSpace=T.SRGBColorSpace;
   const signMesh=new T.Mesh(new T.PlaneGeometry(22,2.75),new T.MeshBasicMaterial({map:signTexture,side:T.DoubleSide}));
   signMesh.position.set(0,11.55,22.16);plaza.add(signMesh);
  }else box(plaza,0,11.55,22.16,22,2.75,.10,'#152a35');
  // Public forecourt details: low planters, benches, bollards and pedestrian lighting.
  for(const x of [-18,18]){
   box(plaza,x,.48,32,4.2,.96,2.0,'#6d7771');
   box(plaza,x,.98,32,2.8,.78,1.35,'#536f58');
   box(plaza,x-.72,1.30,32,.92,.48,.92,'#607b60');box(plaza,x+.72,1.30,32,.92,.48,.92,'#607b60');
   box(plaza,x,1.0,37,4.0,.18,1.0,'#536168');
   for(const z of [36.5,37.5])box(plaza,x,1.42,z,3.7,.72,.12,'#8b9696');
  }
  for(const x of [-13,-9,-5,5,9,13])box(plaza,x,.52,27,.20,1.04,.20,'#48565a');
  for(const x of [-23,23]){
   const pole=new T.Mesh(new T.CylinderGeometry(.075,.12,7,10),mat('#4c5b60'));pole.position.set(x,3.5,35);plaza.add(pole);
   box(plaza,x,7.0,35,.72,.18,.48,'#d7d2bd');
   box(plaza,x,6.82,35,.54,.08,.34,'#f1dfb2');
  }
 }else{
 ellipse(plaza,1,11,24,21,5.5,'#a9afb0');
 ellipse(plaza,1,1.4,25,22,11.4,'#6b7782');
 ellipse(plaza,1,.65,25.4,22.5,10.6,accent);
 for(let i=0;i<40;i++){
  const a=i*Math.PI*2/40;
  const pillar=box(plaza,24*Math.sin(a),4.8,21*Math.cos(a),.30,9.3,.45,'#d9dad7');pillar.rotation.y=a;
 }
 }
 if(facade!=='urban'){
  box(plaza,0,2.6,22.1,10.2,5.2,.45,'#223d4c');
  for(const x of [-4,-2,0,2,4])box(plaza,x,2.6,22.4,.12,5.2,.14,'#d4d8d9');
  box(plaza,0,5.4,24,12,.38,4.2,accent);
  for(const x of [-6,6])box(plaza,x,2.65,24,.4,5.3,.4,'#a2a8a9');
 }
 // Separate public interior: court, clear concourse and original lower/upper tiers.
 box(hall,0,-.16,0,40,.32,37,'#333c43');
 const basketball=new T.Group(),hockey=new T.Group();hall.add(basketball,hockey);
 box(basketball,0,.035,0,20,.07,23,'#be9968');
 box(basketball,0,.077,0,.055,.012,23,'#f4eee3');
 for(const z of [-10.9,10.9])box(basketball,0,.079,z,19.4,.014,.065,'#f4eee3');
 for(const x of [-9.65,9.65])box(basketball,x,.079,0,.065,.014,21.8,'#f4eee3');
 const ring=new T.Mesh(new T.RingGeometry(1.72,1.78,48),new T.MeshBasicMaterial({color:'#f4eee3',side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.09;basketball.add(ring);
 for(const side of [-1,1]){
  const z=side*10.8;box(basketball,0,1.45,z,.16,2.9,.16,'#64717b');box(basketball,0,2.75,z-side*.6,1.65,.92,.08,'#e2ebef');
  const hoop=new T.Mesh(new T.TorusGeometry(.24,.035,8,24),mat('#e36c2d'));hoop.rotation.x=Math.PI/2;hoop.position.set(0,2.55,z-side*.95);basketball.add(hoop);
  for(let row=0;row<4;row++){
   const x=side*(12.6+row*.95),y=.18+row*.48;
   box(hall,x,y/2,0,1.0,y,21.8,'#666d73');
   for(let j=-10;j<=10;j++){
    box(hall,x,y+.29,j,.68,.15,.72,accent);box(hall,x+side*.32,y+.55,j,.11,.55,.72,accent);
   }
  }
  box(hall,side*19.8,5,0,.35,10,37,'#303843');
  box(hall,0,5,side*18.3,40,10,.35,'#303843');
  for(let z=-14;z<=14;z+=7)box(hall,side*19.35,6.5,z,.18,.20,3,'#eaf3ff');
 }
 if(sports.includes('ice-hockey')){
  // Compressed recreational rink presentation, within the same blocked spectator footprint.
  box(hockey,0,.035,0,20,.07,23,'#dcecf0');
  for(const z of [-5,5])box(hockey,0,.08,z,19.6,.014,.16,'#3269a7');
  box(hockey,0,.081,0,19.6,.014,.12,'#b33c42');
  const center=new T.Mesh(new T.RingGeometry(1.7,1.76,48),new T.MeshBasicMaterial({color:'#3269a7',side:T.DoubleSide}));center.rotation.x=-Math.PI/2;center.position.y=.09;hockey.add(center);
  for(const side of [-1,1]){
   box(hockey,side*10.05,.5,0,.2,1,23.2,'#f0eee8');
   box(hockey,0,.5,side*11.55,20,1,.2,'#f0eee8');
   box(hockey,side*10.05,.095,0,.23,.19,23.2,'#dcb83e');
   box(hockey,0,.095,side*11.55,20,.19,.23,'#dcb83e');
   for(const x of [-1.05,1.05])box(hockey,x,.6,side*9.4,.10,1.2,.1,'#b43a43');
   box(hockey,0,1.2,side*9.4,2.2,.10,.1,'#b43a43');
   box(hockey,0,.09,side*10,2.2,.12,1.2,'#d1e4e8');
  }
 }
 hockey.visible=false;
 function setSport(sport){if(!sports.includes(sport))return false;basketball.visible=sport==='basketball';hockey.visible=sport==='ice-hockey';return true;}
 // In-world screen is a physical placeholder. Video remains in the official player dialog.
 box(hall,0,8.7,0,5.8,2.9,5.8,'#161d26');
 for(const side of [-1,1]){
  box(hall,0,8.7,side*2.94,5.35,2.35,.08,'#314e62');
  box(hall,side*2.94,8.7,0,.08,2.35,5.35,'#314e62');
 }
 box(hall,0,10.8,0,.22,2.0,.22,'#8c9da8');
 for(const seat of seats){
  box(hall,seat.x,.12,seat.z,.75,.24,.85,'#76818c');
  box(hall,seat.x,.43,seat.z,.65,.15,.7,accent);
  box(hall,seat.x+Math.sign(seat.x)*.30,.73,seat.z,.11,.55,.70,accent);
 }
 return {plaza,hall,setSport,plazaLights};
}
