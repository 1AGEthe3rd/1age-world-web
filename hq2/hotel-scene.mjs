import * as T from '../space/shared/three.module.js';
import {hotelFloors,hotelRooms,hotelClear} from './hotel-model.mjs';
export function createHotelScene(zone){
 const scene=new T.Scene(),stations=[],blocks=[],geo=new T.BoxGeometry(1,1,1);
 scene.background=new T.Color('#c5bcae');
 function box(x,y,z,w,h,d,color,solid=false){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.7}));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);if(solid)blocks.push([x-w/2,x+w/2,z-d/2,z+d/2]);return m;}
 function sign(title,x,z,target,description){const c=document.createElement('canvas');c.width=768;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#293c43';ctx.fillRect(0,0,768,160);ctx.fillStyle='#f4dfb8';ctx.font='bold 42px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,384,80,730);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(2.7,.56),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.position.set(x,1.65,z);scene.add(m);m.userData.harborStation={title,target,description};stations.push(m);}
 box(0,-.12,0,16,.24,24,'#a49a8a');box(0,3.4,0,16,.2,24,'#e2d8c8');
 for(const x of [-7.9,7.9])box(x,1.7,0,.2,3.4,24,'#d4c7b5');
 for(const z of [-11.9,11.9])box(0,1.7,z,16,3.4,.2,'#d4c7b5');
 for(const z of [-8,-2,4,10])box(0,3.22,z,2,.08,.35,'#fff0cb');
 const floor=hotelFloors[zone],room=hotelRooms[zone];
 if(zone==='hotelLift'){
  box(0,.015,0,5,.03,18,'#6d777b');
  for(const x of [-3,3]){box(x,1.5,-6,2.6,3,.18,'#8d9699',true);box(x,1.5,-5.88,.035,3,.035,'#414b50');}
  sign('Floor 2 · Guest rooms',-3,-5.5,'hotelGuest','Simulated elevator transition.');
  sign('Floor 3 · Suites',3,-5.5,'hotelSuite','Simulated elevator transition.');
  sign('Lobby · Reception',0,8,'resort','Return to resort lobby scene.');
 }else if(floor){
  box(0,.015,0,4,.03,23,'#68534c');
  for(const [i,n] of floor.rooms.entries()){const x=i===0?-4:4;box(x,1.5,-5,2.6,3,.18,'#755b48',true);sign('Room '+n,x,-4.6,'hotelRoom'+n,'Separate furnished room preview.');}
  sign('Elevator',0,8,'hotelLift','Return to floor selection.');
 }else if(room){
  box(0,.015,-3,12,.03,14,'#b9a58e');
  const beds=room.queen?[-2,2]:[0];
  for(const x of beds){const w=room.queen?1.65:2.1;box(x,.32,-5,w,.64,2.5,'#6c5848',true);box(x,.7,-5,w,.24,2.45,'#f4eee2');box(x,.85,-5.85,w*.8,.16,.45,'#fffaf0');box(x,1.05,-6.35,w+.3,1.9,.18,'#786455',true);}
  box(-5,.45,-1,1.5,.9,.7,'#786455',true);box(-5,1.35,-1,1.2,.65,.12,'#26363c');
  box(5,.45,-1,1.5,.9,.7,'#786455',true);
  if(room.suite){box(-4,.48,4,3,.96,.9,'#526b70',true);box(-4,.45,2.6,1.4,.9,.8,'#927e63',true);}
  box(0,1.8,-11.75,8,2.4,.08,'#7898ad');
  sign('Return to corridor',0,8,room.floor,'Return to guest floor.');
 }
 scene.add(new T.HemisphereLight('#fff1d9','#8b8075',2));const light=new T.DirectionalLight('#fff0d4',1.5);light.position.set(3,8,5);scene.add(light);
 return {scene,stations,spawn:10,clear:(x,z)=>hotelClear(x,z,blocks),harborZone:zone,weatherExterior:null,trafficLabel:'Original hotel concept · separate scene'};
}
