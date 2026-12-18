import {createHotelScene} from './hotel-scene.mjs';
import {casinoVenues} from './casino-venues.mjs';
import * as T from '../space/shared/three.module.js';
import {createResortInterior} from './resort-interior.mjs';
import {layout,harborClear} from './harbor-model.mjs';
import {isOutdoorHarbor} from '../world/gameplay/weather-regions.mjs';
export function createHarborScene(zone){
 if(zone.startsWith('hotel'))return createHotelScene(zone);
 if(zone==='resort')return createResortInterior();
 if(Object.hasOwn(casinoVenues,zone))return createResortInterior(casinoVenues[zone]);
 const plan=layout[zone];if(!plan)throw Error('Unknown harbor zone');
 const scene=new T.Scene(),stations=[],geometry=new T.BoxGeometry(1,1,1),materials=new Map();
 const waterfront=zone==='waterfront',arrival=zone==='arrival',oldTown=zone==='alexandria',station=zone==='alexandriaStation';
 scene.background=new T.Color(waterfront||arrival||oldTown||station?'#9eb9cf':'#14242e');
 function material(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65}));return materials.get(color);}
 function box(x,y,z,w,h,d,color){const o=new T.Mesh(geometry,material(color));o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);return o;}
 function sign(text,x,y,z,width,station=null){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;const ctx=canvas.getContext('2d');ctx.fillStyle='#203a40';ctx.fillRect(0,0,768,144);ctx.fillStyle='#f0e1bd';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 49px system-ui';ctx.fillText(text,384,72,730);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(width,width*144/768),new T.MeshBasicMaterial({map,side:T.DoubleSide}));mesh.position.set(x,y,z);scene.add(mesh);if(station){mesh.userData.harborStation=station;stations.push(mesh);}return mesh;}
 const [l,r,t,b]=plan.bounds;
 box(0,-.13,0,r-l,.26,b-t,waterfront?'#a59a88':'#b3a999');
 if(waterfront){
  box(38,-.28,0,48,.20,90,'#456f84');
  for(let i=-22;i<=22;i+=2){box(13.65,.55,i,.08,1.1,.08,'#53656e');}
  for(const y of [.58,1.02])box(13.65,y,0,.08,.08,45,'#687982');
  box(1,.008,0,5,.016,44,'#c4baa8');
  for(let z=-20;z<=20;z+=8){box(11,2.25,z,.12,4.5,.12,'#374950');box(11,4.5,z,.7,.18,.45,'#e8d6a3');}
  for(let i=0;i<3;i++){const [a,b,c,d]=plan.blocks[i],x=(a+b)/2,z=(c+d)/2;box(x,4,z,b-a,8,d-c,['#b4a898','#a09b92','#bdad94'][i]);box(b+.02,1.9,z,.10,3,d-c-1,'#375461');for(let w=c+1;w<d;w+=2)box(b+.07,5.7,w,.13,1.7,1.3,'#4c6574');}
  // Original miniature observation wheel: landmark only; no ride, no actual dimensions.
  const wx=10,wz=0,wy=7.5,R=6.5;
  const rim=new T.Mesh(new T.TorusGeometry(R,.12,8,48),material('#e6e1d3'));rim.position.set(wx,wy,wz);scene.add(rim);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=wx+R*Math.cos(a),y=wy+R*Math.sin(a);const spoke=box(wx+(x-wx)/2,wy+(y-wy)/2,wz,.08,R,.08,'#d6d4ca');spoke.rotation.z=a-Math.PI/2;box(x,y-.4,wz,.78,.8,.72,'#ddd6b9');}
  for(const dx of [-2,2])box(wx+dx,2.8,wz,.30,5.6,.30,'#a4b0b2');
  for(const [a,b,c,d] of plan.blocks.slice(3))box((a+b)/2,.35,(c+d)/2,b-a,.7,d-c,'#596967');
  sign('NATIONAL HARBOR · CONCEPT',0,3.3,-22,10);
 }else if(arrival){
  // Original stepped resort mass, no actual MGM facade reproduction or logos.
  box(0,4.1,-10,38,8.2,10,'#dad8ce');box(0,13.1,-11,23,10,7,'#c2c9cb');box(0,18.7,-11,23.4,1.2,7.4,'#f1e8d6');
  for(let x=-10;x<=10;x+=2){for(let y=9.5;y<=17.5;y+=2)box(x,y,-7.45,1.35,1.4,.10,'#4d6a7e');}
  for(let x=-16;x<=16;x+=4)box(x,3.5,-4.97,2.6,3.3,.12,'#486779');
  box(0,4.85,-2.5,9,.32,5.2,'#c7b58c');for(const x of [-4.2,4.2])box(x,2.35,-.3,.28,4.7,.28,'#bcb6a7');
  box(0,.012,7,8,.024,19,'#bfb8aa');
  for(const [a,b,c,d] of plan.blocks.slice(1,3)){box((a+b)/2,.5,(c+d)/2,b-a,1,d-c,'#6c7d63');for(let z=c+1;z<d;z+=2)box((a+b)/2,1.1,z,1.4,1.2,1.4,'#516b51');}
  sign('1AGE HARBOR RESORT',0,6.5,-4.9,9);
 }else if(oldTown||station){
  // Original brick streetscape inspired by Old Town, not a surveyed reconstruction.
  box(0,.012,0,7,.024,b-t,'#555958');
  for(const x of [-5.3,5.3])box(x,.045,0,2.8,.09,b-t,'#a4907c');
  for(let z=t+2;z<b;z+=5){box(0,.038,z,.11,.015,2,'#d6c9a2');}
  const facadeColors=['#965c48','#ad755f','#b58e73','#866052'];
  for(let i=0;i<plan.blocks.length;i++){
   const [a,b,c,d]=plan.blocks[i],x=(a+b)/2,z=(c+d)/2;
   if(oldTown&&i>=3){box(x,.35,z,b-a,.7,d-c,'#797b68');continue;}
   const height=6+i%2*2;
   box(x,height/2,z,b-a,height,d-c,facadeColors[i%4]);
   box(x,height+.15,z,b-a+.24,.3,d-c+.24,'#d2c4b3');
   const face=x<0?b+.02:a-.02;
   for(let zz=c+1;zz<d;zz+=2){
    for(let y=3;y<height-1;y+=2.3){box(face,y,zz,.12,1.5,1.12,'#ded9c8');box(face+(x<0?.07:-.07),y,zz,.08,1.2,.88,'#45616f');}
    box(face,1.15,zz,.12,2.2,1.3,'#3a4b4c');
   }
  }
  for(const x of [-5.4,5.4])for(let z=t+3;z<b;z+=8){box(x,2,z,.10,4,.10,'#39423f');box(x,4,z,.36,.35,.36,'#f4dfaf');}
  if(oldTown){
   box(42,-.25,0,52,.18,94,'#527d91');
   for(let z=t+1;z<b;z+=2)box(15.6,.55,z,.09,1.1,.09,'#54646d');
   box(15.6,1,0,.09,.10,b-t-1,'#65757d');
   sign('OLD TOWN · WATERFRONT',-5.4,3.0,-24,5.4);
  }else{
   box(0,4,-22,11,.35,4,'#75808a');
   sign('KING ST–OLD TOWN',-5.4,3.0,-22.3,4.8);
  }
 }else{
  for(const x of [-13.8,13.8])box(x,4,0,.35,8,38,'#b0ac9e');
  for(const z of [-18.8,18.8])box(0,4,z,28,8,.35,'#b0ac9e');
  box(0,8,0,28,.2,38,'#3f4d54');box(0,.01,0,4,.02,36,'#344f53');
  for(let z=-16;z<=16;z+=8){box(0,7.8,z,23,.3,.4,'#8b7755');box(0,7.55,z,10,.09,.25,'#f3dcb0');}
  for(const [a,b,c,d] of plan.blocks.slice(0,4)){box((a+b)/2,1.3,(c+d)/2,b-a,2.6,d-c,'#766d60');box((a+b)/2,2.65,(c+d)/2,b-a,.1,d-c,'#b6a584');}
  box(0,.65,-12.5,6,1.3,3,'#505f62');box(0,1.35,-12.5,6,.1,3,'#c7ad76');
  box(0,.48,-1.5,4.4,.96,3,'#524336');box(0,1,-1.5,4.4,.10,3,'#315a47');
  sign('1AGE HARBOR RESORT',0,4.2,-18.45,10);
  sign('INDEPENDENT CONCEPT',0,2.6,-18.4,6);
 }
 for(const st of plan.stations)sign(st.title,st.x,2.7,st.z,2.2,st);
 const ambient=new T.HemisphereLight('#f6f3e7','#7e8b91',2.2);scene.add(ambient);const sun=new T.DirectionalLight('#fff1d8',2.1);sun.position.set(-10,24,15);scene.add(sun);
 const weatherExterior=isOutdoorHarbor(zone)?{scene,sun,ambient}:null;
 if(weatherExterior)scene.fog=new T.Fog(scene.background,12,180);
 return {scene,stations,spawn:plan.spawn,clear:(x,z)=>harborClear(zone,x,z),harborZone:zone,weatherExterior};
}
