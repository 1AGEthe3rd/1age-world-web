import * as T from '../space/shared/three.module.js';
import {exhibits,obstacles,spawn,treasuryClear} from './treasury-model.mjs';
export function createTreasuryInterior(){
 const scene=new T.Scene(),stations=[],geometry=new T.BoxGeometry(1,1,1),materials=new Map();
 scene.background=new T.Color('#18252d');
 function box(x,y,z,w,h,d,color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.58}));
  const mesh=new T.Mesh(geometry,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);return mesh;
 }
 function sign(text,x,y,z,width,exhibit=null){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#122c36';ctx.fillRect(0,0,768,144);ctx.strokeStyle='#bb9b60';ctx.strokeRect(8,8,752,128);
  ctx.fillStyle='#e7dbc1';ctx.font='600 52px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,72,700);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*144/768),new T.MeshBasicMaterial({map}));mesh.position.set(x,y,z);scene.add(mesh);
  if(exhibit){mesh.userData.exhibit=exhibit;stations.push(mesh);}return mesh;
 }
 box(0,-.13,0,22,.26,30,'#b4b3a7');
 box(0,.009,0,3,.018,28,'#49646a');
 for(const x of [-10.8,10.8])box(x,3.6,0,.35,7.2,30,'#aaa99f');
 for(const z of [-14.9,14.9])box(0,3.6,z,22,7.2,.28,'#aaa99f');
 box(0,7.2,0,22,.18,30,'#5e7074');
 for(const side of [-1,1]){
  for(const z of [-11,0,11]){
   box(side*9,3.4,z,1.1,6.8,1.1,'#a6a59b');
   box(side*9,.18,z,1.3,.36,1.3,'#726f66');
   box(side*9,6.55,z,1.3,.35,1.3,'#c2b69a');
  }
  for(let z=-12;z<=12;z+=6){
   box(side*10.55,3.7,z,.1,3.5,3.5,'#3b5967');
   box(side*10.45,3.7,z,.12,3.5,.09,'#b6b4a5');
  }
 }
 for(let z=-12;z<=12;z+=6){
  box(0,6.88,z,20,.32,.36,'#46565c');
  box(0,6.68,z,7.6,.08,.24,'#e6d6ac');
 }
 sign('1AGE TREASURY',0,4.4,-14.6,8.8);
 sign('EDUCATIONAL PREVIEW',0,2.5,-14.55,5.6);
 for(const e of exhibits){
  box(e.x,.5,e.z,3.1,1,1.5,'#45545a');
  box(e.x,1.04,e.z,3.18,.09,1.58,'#b8a47e');
  box(e.x,1.62,e.z-.12,2.8,1,.16,'#203744');
  sign(e.title,e.x,1.65,e.z+.02,2.6,e);
  box(e.x,.015,e.z+2.05,2.4,.03,1.5,'#b4a07b');
 }
 const ambient=new T.HemisphereLight('#f6f1de','#83939e',2.2);scene.add(ambient);
 const light=new T.DirectionalLight('#fff3cf',2.3);light.position.set(-4,7,8);scene.add(light);
 return {scene,stations,spawn,clear:treasuryClear};
}
